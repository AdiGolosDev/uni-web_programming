<?php
require_once __DIR__ . '/BaseService.php';
require_once __DIR__ . '/../dao/TeamMemberDao.php';
require_once __DIR__ . '/../dao/TeamDao.php';
require_once __DIR__ . '/../dao/PokemonDao.php';
require_once __DIR__ . '/../dao/GameDao.php';
require_once __DIR__ . '/TeamService.php';

class TeamMemberService extends BaseService {
    protected $entity_name = 'Team member';
    private $team_dao;
    private $pokemon_dao;
    private $game_dao;

    public function __construct() {
        parent::__construct(new TeamMemberDao());
        $this->team_dao = new TeamDao();
        $this->pokemon_dao = new PokemonDao();
        $this->game_dao = new GameDao();
    }

    public function get_by_team($team_id, $current_user = null) {
        Validator::integer($team_id, 'team_id', 1);
        $team = $this->team_dao->get_by_id($team_id);
        if (!$team) {
            throw new NotFoundException('Team not found.');
        }
        (new TeamService())->assert_team_readable($team, $current_user);
        return $this->dao->get_by_team($team_id);
    }

    public function get_by_id($id, $current_user = null) {
        $member = parent::get_by_id($id);
        $team = $this->team_dao->get_by_id($member['team_id']);
        (new TeamService())->assert_team_readable($team, $current_user);
        return $member;
    }

    public function add($entity, $current_user = null) {
        $team = $this->team_dao->get_by_id($entity['team_id'] ?? 0);
        if (!$team) {
            throw new NotFoundException('Team not found.');
        }
        (new TeamService())->assert_team_writable($team, $current_user);
        if (!isset($entity['slot']) || trim((string) $entity['slot']) === '') {
            if (isset($entity['team_id'])) {
                Validator::integer($entity['team_id'], 'team_id', 1);
                $entity['slot'] = $this->dao->next_free_slot($entity['team_id']);
                if ($entity['slot'] === null) {
                    throw new ValidationException('This team already has 6 Pokémon.');
                }
            }
        }
        return parent::add($this->empty_to_null($entity, ['nickname']));
    }

    public function update($entity, $id, $current_user = null) {
        $current = parent::get_by_id($id);
        $current_user = $this->require_user($current_user);
        $old_team = $this->team_dao->get_by_id($current['team_id']);
        (new TeamService())->assert_team_writable($old_team, $current_user);

        if (isset($entity['team_id']) && (int) $entity['team_id'] !== (int) $current['team_id']) {
            throw new ForbiddenException('Team members cannot be moved to another team.');
        }

        $entity['team_id'] = $current['team_id'];
        $entity = $this->empty_to_null($entity, ['nickname']);
        $this->validate($entity, $id);
        $this->dao->update($entity, $id);
        return $this->dao->get_by_id($id);
    }

    public function delete($id, $current_user = null) {
        $member = parent::get_by_id($id);
        $team_id = (int) $member['team_id'];
        $this->dao->begin_transaction();
        try {
            $team = $this->team_dao->get_by_id_for_update($team_id);
            if (!$team) {
                throw new NotFoundException('Team not found.');
            }
            $member = $this->dao->get_by_id_for_update($id);
            if (!$member) {
                throw new NotFoundException('Team member not found.');
            }
            if ((int) $member['team_id'] !== $team_id) {
                throw new ValidationException('This team member changed teams. Reload and try again.');
            }
            (new TeamService())->assert_team_writable($team, $current_user);
            if (count($this->dao->lock_by_team($team_id)) <= 1) {
                throw new ValidationException('A team must contain at least one Pokémon.');
            }
            $this->dao->delete($id);
            $this->dao->commit();
        } catch (Throwable $e) {
            $this->dao->rollback();
            throw $e;
        }
    }

    public function swap_slots($team_id, $slot_a, $slot_b, $current_user = null) {
        Validator::integer($team_id, 'team_id', 1);
        Validator::integer($slot_a, 'slot_a', 1, 6);
        Validator::integer($slot_b, 'slot_b', 1, 6);
        if ((int) $slot_a === (int) $slot_b) {
            throw new ValidationException('Choose two different slots to swap.');
        }
        $team = $this->team_dao->get_by_id($team_id);
        if (!$team) {
            throw new NotFoundException('Team not found.');
        }
        (new TeamService())->assert_team_writable($team, $current_user);

        $a = null;
        $b = null;
        foreach ($this->dao->get_by_team($team_id) as $member) {
            if ((int) $member['slot'] === (int) $slot_a) { $a = $member; }
            if ((int) $member['slot'] === (int) $slot_b) { $b = $member; }
        }
        if (!$a || !$b) {
            throw new ValidationException('Both slots must contain a Pokémon to be swapped.');
        }

        $this->dao->begin_transaction();
        try {
            $this->dao->update(['pokemon_id' => $b['pokemon_id'], 'nickname' => $b['nickname']], $a['id']);
            $this->dao->update(['pokemon_id' => $a['pokemon_id'], 'nickname' => $a['nickname']], $b['id']);
            $this->dao->commit();
        } catch (Throwable $e) {
            $this->dao->rollback();
            throw $e;
        }
        return $this->dao->get_by_team($team_id);
    }

    protected function validate($entity, $id = null) {
        Validator::required($entity, ['pokemon_id', 'team_id', 'slot']);
        Validator::integer($entity['pokemon_id'], 'pokemon_id', 1);
        Validator::integer($entity['team_id'], 'team_id', 1);
        Validator::integer($entity['slot'], 'slot', 1, 6);

        $team = $this->team_dao->get_by_id($entity['team_id']);
        if (!$team) {
            throw new ValidationException("Field 'team_id' does not match an existing team.");
        }
        $pokemon = $this->pokemon_dao->get_by_id($entity['pokemon_id']);
        if (!$pokemon) {
            throw new ValidationException("Field 'pokemon_id' does not match an existing Pokémon.");
        }

        $game = $this->game_dao->get_by_id($team['game_id']);
        if ((int) $pokemon['generation'] > (int) $game['generation']) {
            throw new ValidationException(
                "{$pokemon['name']} (generation {$pokemon['generation']}) is not available in {$game['name']} (generation {$game['generation']}).");
        }

        foreach ($this->dao->get_by_team($entity['team_id']) as $member) {
            if ((int) $member['slot'] === (int) $entity['slot'] && $member['id'] != $id) {
                throw new ValidationException("Slot {$entity['slot']} of this team is already taken.");
            }
        }

        if (isset($entity['nickname']) && trim((string) $entity['nickname']) !== '') {
            Validator::length($entity['nickname'], 'nickname', 1, 50);
        }
    }

    private function require_user($current_user) {
        if (!$current_user) {
            throw new UnauthorizedException('Missing authentication token.');
        }
        return $current_user;
    }
}