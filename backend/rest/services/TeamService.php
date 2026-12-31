<?php
require_once __DIR__ . '/BaseService.php';
require_once __DIR__ . '/../dao/TeamDao.php';
require_once __DIR__ . '/../dao/UserDao.php';
require_once __DIR__ . '/../dao/GameDao.php';
require_once __DIR__ . '/../dao/TeamMemberDao.php';
require_once __DIR__ . '/../dao/PokemonDao.php';
require_once __DIR__ . '/../dao/TypeDao.php';
require_once __DIR__ . '/../dao/TypeEffectivenessDao.php';
require_once __DIR__ . '/../../utils/Roles.php';

class TeamService extends BaseService {
    protected $entity_name = 'Team';
    private $user_dao;
    private $game_dao;
    private $member_dao;
    private $pokemon_dao;
    private $type_dao;
    private $effectiveness_dao;

    public function __construct() {
        parent::__construct(new TeamDao());
        $this->user_dao = new UserDao();
        $this->game_dao = new GameDao();
        $this->member_dao = new TeamMemberDao();
        $this->pokemon_dao = new PokemonDao();
        $this->type_dao = new TypeDao();
        $this->effectiveness_dao = new TypeEffectivenessDao();
    }

    public function get_by_id($id, $current_user = null) {
        $team = $this->dao->get_details($id);
        if (!$team) {
            throw new NotFoundException("{$this->entity_name} not found.");     // %%% the 404 pattern
        }
        $this->assert_team_readable($team, $current_user);
        return $team;
    }

    public function get_analysis($id, $current_user = null) {
        $team = $this->get_by_id($id, $current_user);
        $members = $this->member_dao->get_by_team($id);
        $matchups = [];
        foreach ($this->effectiveness_dao->get_all() as $row) {
            $matchups[(int) $row['attacker_type_id']][(int) $row['defender_type_id']] = (float) $row['multiplier'];
        }

        $type_results = [];
        $warnings = [];
        foreach ($this->type_dao->get_all() as $attacking_type) {
            $type_id = (int) $attacking_type['id'];
            $counts = ['weak_count' => 0, 'resist_count' => 0, 'immune_count' => 0, 'neutral_count' => 0];
            $strongest_multiplier = null;

            foreach ($members as $member) {
                if (!array_key_exists($type_id, $matchups)
                    || !array_key_exists((int) $member['type1_id'], $matchups[$type_id])) {
                    throw new RuntimeException('Type effectiveness data is incomplete.');
                }

                $multiplier = $matchups[$type_id][(int) $member['type1_id']];
                if ($member['type2_id'] !== null) {
                    if (!array_key_exists((int) $member['type2_id'], $matchups[$type_id])) {
                        throw new RuntimeException('Type effectiveness data is incomplete.');
                    }
                    $multiplier *= $matchups[$type_id][(int) $member['type2_id']];
                }

                $strongest_multiplier = $strongest_multiplier === null
                    ? $multiplier
                    : max($strongest_multiplier, $multiplier);

                if ($multiplier > 1) {
                    $counts['weak_count']++;
                } elseif ($multiplier == 0) {
                    $counts['immune_count']++;
                } elseif ($multiplier < 1) {
                    $counts['resist_count']++;
                } else {
                    $counts['neutral_count']++;
                }
            }

            $type_results[] = [
                'type_id' => $type_id,
                'type' => $attacking_type['name'],
                ...$counts,
                'strongest_multiplier' => $strongest_multiplier
            ];

            if ($members !== [] && $counts['weak_count'] >= 2) {
                $warnings[] = [
                    'type_id' => $type_id,
                    'type' => $attacking_type['name'],
                    'reason' => 'weak_to_multiple_members',
                    'message' => $attacking_type['name'] . ' is super effective against ' . $counts['weak_count'] . ' team members.'
                ];
            }
            if ($members !== [] && $counts['resist_count'] === 0) {
                $warnings[] = [
                    'type_id' => $type_id,
                    'type' => $attacking_type['name'],
                    'reason' => 'no_members_resist',
                    'message' => 'No team members resist ' . $attacking_type['name'] . '.'
                ];
            }
        }

        return [
            'team_id' => (int) $team['id'],
            'member_count' => count($members),
            'types' => $type_results,
            'warnings' => $warnings
        ];
    }

    public function get_public($limit = 20, $offset = 0) {
        Validator::integer($limit, 'limit', 1, 100);        // RULE: at most 100 per page
        Validator::integer($offset, 'offset', 0);           // RULE: offset cannot be negative
        return $this->with_members($this->dao->get_public((int) $limit, (int) $offset));
    }

    public function get_by_user($user_id, $current_user = null) {
        $this->assert_user_access($user_id, $current_user);
        Validator::integer($user_id, 'user_id', 1);
        if (!$this->user_dao->get_by_id($user_id)) {
            throw new NotFoundException('User not found.');
        }
        return $this->with_members($this->dao->get_by_user($user_id));
    }

    /** Adds a 'members' list to every team of a team list. */
    private function with_members($teams) {
        $members_by_team = [];
        foreach ($this->member_dao->get_by_teams(array_column($teams, 'id')) as $member) {
            $members_by_team[$member['team_id']][] = $member;
        }
        foreach ($teams as &$team) {
            $team['members'] = $members_by_team[$team['id']] ?? [];
        }
        return $teams;
    }

    public function add($entity, $current_user = null) {
        $current_user = $this->require_user($current_user);
        $members = $entity['members'] ?? null;
        if (!is_array($members) || count($members) < 1 || count($members) > 6) {
            throw new ValidationException('A team must contain between 1 and 6 Pokémon.');
        }
        $members = array_values($members);
        unset($entity['members']);

        $entity['user_id'] = $current_user['id'];

        $this->dao->begin_transaction();
        try {
            $created = parent::add($this->empty_to_null($entity, ['challenge', 'description']));
            $member_service = new TeamMemberService();
            foreach ($members as $index => $member) {
                if (!is_array($member)) {
                    throw new ValidationException('Each team member must be an object.');
                }
                $member['team_id'] = $created['id'];
                if (!isset($member['slot'])) {
                    $member['slot'] = $index + 1;
                }
                $member_service->add($member, $current_user);
            }
            $this->dao->commit();
            return $this->dao->get_details($created['id']);
        } catch (Throwable $e) {
            $this->dao->rollback();
            throw $e;
        }
    }

    public function update($entity, $id, $current_user = null) {
        $current = $this->dao->get_by_id($id);
        if (!$current) {
            throw new NotFoundException("{$this->entity_name} not found.");
        }
        $this->assert_team_writable($current, $current_user);
        $entity['user_id'] = $current['user_id'];
        $entity = $this->empty_to_null($entity, ['challenge', 'description']);
        $this->validate($entity, $id);
        $this->dao->update($entity, $id);
        return $this->dao->get_details($id);
    }

    public function delete($id, $current_user = null) {
        $team = $this->dao->get_by_id($id);
        if (!$team) {
            throw new NotFoundException("{$this->entity_name} not found.");
        }
        $current_user = $this->require_user($current_user);
        if ($current_user['role'] !== Roles::ADMIN && (int) $team['user_id'] !== (int) $current_user['id']) {
            throw new ForbiddenException('You do not have permission to delete this team.');
        }
        $this->dao->delete($id);
    }

    public function assert_team_readable($team, $current_user = null) {
        if ((bool) $team['is_public']) {
            return;
        }
        $current_user = $this->require_user($current_user);
        if ($current_user['role'] !== Roles::ADMIN && (int) $team['user_id'] !== (int) $current_user['id']) {
            throw new ForbiddenException('You do not have permission to access this team.');
        }
    }

    public function assert_team_writable($team, $current_user = null) {
        $current_user = $this->require_user($current_user);
        if ((int) $team['user_id'] !== (int) $current_user['id']) {
            throw new ForbiddenException('You do not have permission to modify this team.');
        }
    }

    public function assert_user_access_for_service($user_id, $current_user) {
        $this->assert_user_access($user_id, $current_user);
    }

    private function assert_user_access($user_id, $current_user) {
        $current_user = $this->require_user($current_user);
        if ($current_user['role'] !== Roles::ADMIN && (int) $user_id !== (int) $current_user['id']) {
            throw new ForbiddenException('You do not have permission to access this user\'s data.');
        }
    }

    private function require_user($current_user) {
        if (!$current_user) {
            throw new UnauthorizedException('Missing authentication token.');
        }
        return $current_user;
    }

    protected function validate($entity, $id = null) {
        Validator::required($entity, ['user_id', 'game_id', 'name']);
        Validator::length($entity['name'], 'name', 1, 100);
        Validator::integer($entity['user_id'], 'user_id', 1);
        Validator::integer($entity['game_id'], 'game_id', 1);

        if (!$this->user_dao->get_by_id($entity['user_id'])) {
            throw new ValidationException("Field 'user_id' does not match an existing user.");
        }
        $game = $this->game_dao->get_by_id($entity['game_id']);
        if (!$game) {
            throw new ValidationException("Field 'game_id' does not match an existing game.");
        }

        if (isset($entity['challenge']) && trim((string) $entity['challenge']) !== '') {
            Validator::length($entity['challenge'], 'challenge', 1, 100);
        }
        if (isset($entity['description']) && trim((string) $entity['description']) !== '') {
            Validator::length($entity['description'], 'description', 1, 1000);
        }

        if (array_key_exists('is_public', $entity)
            && !in_array($entity['is_public'], [true, false, 0, 1, '0', '1'], true)) {
            throw new ValidationException("Field 'is_public' must be true or false.");
        }

        if ($id !== null) {
            $current = $this->dao->get_by_id($id);
            if ($current['game_id'] != $entity['game_id']) {
                $too_new = $this->count_members_newer_than($id, (int) $game['generation']);
                if ($too_new > 0) {
                    throw new ValidationException(
                        "Cannot switch to {$game['name']}: $too_new Pokémon in this team are too new for that game. Remove them first.");
                }
            }
        }
    }

    private function count_members_newer_than($team_id, $generation) {
        $count = 0;
        foreach ($this->member_dao->get_by_team($team_id) as $member) {
            $pokemon = $this->pokemon_dao->get_by_id($member['pokemon_id']);
            if ((int) $pokemon['generation'] > $generation) {
                $count++;
            }
        }
        return $count;
    }
}