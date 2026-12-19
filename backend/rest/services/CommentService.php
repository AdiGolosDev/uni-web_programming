<?php
require_once __DIR__ . '/BaseService.php';
require_once __DIR__ . '/../dao/CommentDao.php';
require_once __DIR__ . '/../dao/TeamDao.php';
require_once __DIR__ . '/../dao/UserDao.php';
require_once __DIR__ . '/TeamService.php';
require_once __DIR__ . '/../../utils/Roles.php';

class CommentService extends BaseService {
    protected $entity_name = 'Comment';
    private $team_dao;
    private $user_dao;

    public function __construct() {
        parent::__construct(new CommentDao());
        $this->team_dao = new TeamDao();
        $this->user_dao = new UserDao();
    }

    public function get_by_team($team_id, $current_user = null){
        Validator::integer($team_id, 'team_id', 1);
        $team = $this->team_dao->get_by_id($team_id);
        if (!$team) {
            throw new NotFoundException('Team not found.');
        }
        (new TeamService())->assert_team_readable($team, $current_user);
        return $this->dao->get_by_team($team_id);
    }

    public function get_by_user($user_id, $current_user = null) {
        (new TeamService())->assert_user_access_for_service($user_id, $current_user);
        Validator::integer($user_id, 'user_id', 1);
        if (!$this->user_dao->get_by_id($user_id)) {
            throw new NotFoundException('User not found.');
        }
        $comments = $this->dao->get_by_user($user_id);
        return array_values(array_filter($comments, function ($comment) use ($current_user) {
            $team = $this->team_dao->get_by_id($comment['team_id']);
            return $team && (
                (bool) $team['is_public']
                || $current_user['role'] === Roles::ADMIN
                || (int) $team['user_id'] === (int) $current_user['id']
            );
        }));
    }

    public function get_by_id($id, $current_user = null) {
        $comment = parent::get_by_id($id);
        $team = $this->team_dao->get_by_id($comment['team_id']);
        (new TeamService())->assert_team_readable($team, $current_user);
        return $comment;
    }

    public function add($entity, $current_user = null) {
        $current_user = $this->require_user($current_user);
        $entity['user_id'] = $current_user['id'];
        return parent::add($entity);
    }

    public function update($entity, $id, $current_user = null) {
        $current = parent::get_by_id($id);
        $this->assert_comment_writable($current, $current_user);
        $entity['team_id'] = $current['team_id'];
        $entity['user_id'] = $current['user_id'];
        $this->validate($entity, $id);
        $this->dao->update($entity, $id);
        return $this->dao->get_by_id($id);
    }

    public function delete($id, $current_user = null) {
        $comment = parent::get_by_id($id);
        $this->assert_comment_deletable($comment, $current_user);
        $this->dao->delete($id);
    }

    protected function validate($entity, $id = null) {
        Validator::required($entity, ['team_id', 'user_id', 'body']);
        Validator::integer($entity['team_id'], 'team_id', 1);
        Validator::integer($entity['user_id'], 'user_id', 1);
        Validator::length($entity['body'], 'body', 1, 1000);

        $team = $this->team_dao->get_by_id($entity['team_id']);
        if (!$team) {
            throw new ValidationException("Field 'team_id' does not match an existing team.");
        }
        if (!$this->user_dao->get_by_id($entity['user_id'])) {
            throw new ValidationException("Field 'user_id' does not match an existing user.");
        }

        if ($id === null && !$team['is_public']) {
            throw new ValidationException('Comments can only be added to public teams.');
        }
    }

    private function assert_comment_writable($comment, $current_user) {
        $current_user = $this->require_user($current_user);
        $team = $this->team_dao->get_by_id($comment['team_id']);
        (new TeamService())->assert_team_readable($team, $current_user);
        if ((int) $comment['user_id'] !== (int) $current_user['id']) {
            throw new ForbiddenException('You do not have permission to modify this comment.');
        }
    }

    private function assert_comment_deletable($comment, $current_user) {
        $current_user = $this->require_user($current_user);
        $team = $this->team_dao->get_by_id($comment['team_id']);
        (new TeamService())->assert_team_readable($team, $current_user);
        if ($current_user['role'] !== Roles::ADMIN && (int) $comment['user_id'] !== (int) $current_user['id']) {
            throw new ForbiddenException('You do not have permission to delete this comment.');
        }
    }

    private function require_user($current_user) {
        if (!$current_user) {
            throw new UnauthorizedException('Missing authentication token.');
        }
        return $current_user;
    }
}