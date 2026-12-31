<?php
use OpenApi\Attributes as OA;

class UserPaths
{
    #[OA\Get(
        path: '/users',
        security: [['bearerAuth' => []]],
        tags: ['users'],
        summary: 'List all users (never includes password hashes)',
        responses: [
            new OA\Response(response: 200, description: 'List of users', content: new OA\JsonContent(type: 'array', items: new OA\Items(ref: '#/components/schemas/User')))
        ]
    )]
    public function getUsers() {}

    #[OA\Get(
        path: '/users/{id}',
        security: [['bearerAuth' => []]],
        tags: ['users'],
        summary: 'Get one user',
        description: 'Users can read themselves; admins can read any user. Password hashes are never returned.',
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, example: 1, schema: new OA\Schema(type: 'integer'))],
        responses: [
            new OA\Response(response: 200, description: 'The user', content: new OA\JsonContent(ref: '#/components/schemas/User')),
            new OA\Response(response: 403, description: 'Only the user or an admin may read this account', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 404, description: 'User not found', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function getUsersById() {}

    #[OA\Get(
        path: '/users/{id}/profile',
        security: [['bearerAuth' => []]],
        tags: ['users'],
        summary: 'Profile with the favorite Pokémon and the game currently played',
        description: 'Users can read themselves; admins can read any user profile.',
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, example: 1, schema: new OA\Schema(type: 'integer'))],
        responses: [
            new OA\Response(response: 200, description: 'The profile', content: new OA\JsonContent(ref: '#/components/schemas/UserProfile')),
            new OA\Response(response: 403, description: 'Only the user or an admin may read this profile', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 404, description: 'User not found', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function getUsersByIdProfile() {}

    #[OA\Get(
        path: '/users/{id}/teams',
        security: [['bearerAuth' => []]],
        tags: ['users', 'teams'],
        summary: 'Teams of one user (the "Your teams" tab)',
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, example: 1, schema: new OA\Schema(type: 'integer'))],
        responses: [
            new OA\Response(response: 200, description: 'The user\'s teams with their members, newest first', content: new OA\JsonContent(type: 'array', items: new OA\Items(ref: '#/components/schemas/TeamWithMembers'))),
            new OA\Response(response: 404, description: 'User not found', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function getUsersByIdTeams() {}

    #[OA\Get(
        path: '/users/{id}/comments',
        security: [['bearerAuth' => []]],
        tags: ['users', 'comments'],
        summary: 'Comments written by one user',
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, example: 1, schema: new OA\Schema(type: 'integer'))],
        responses: [
            new OA\Response(response: 200, description: 'The user\'s comments, newest first', content: new OA\JsonContent(type: 'array', items: new OA\Items(ref: '#/components/schemas/Comment'))),
            new OA\Response(response: 404, description: 'User not found', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function getUsersByIdComments() {}

    #[OA\Post(
        path: '/users',
        security: [['bearerAuth' => []]],
        tags: ['users'],
        summary: 'Create a user',
        description: 'Admin use (the role may be set). Public registration comes with authentication.',
        requestBody: new OA\RequestBody(required: true, content: new OA\JsonContent(ref: '#/components/schemas/UserInput')),
        responses: [
            new OA\Response(response: 201, description: 'Created user', content: new OA\JsonContent(ref: '#/components/schemas/User')),
            new OA\Response(response: 400, description: 'Invalid data, or username/email already taken', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function postUsers() {}

    #[OA\Put(
        path: '/users/{id}',
        security: [['bearerAuth' => []]],
        tags: ['users'],
        summary: 'Update a profile',
        description: 'Users can update themselves; admins can update other users. A user changing their own username must provide current_password. Admin edits of other users do not require a current password. Email and role changes are not available to trainers here; change roles with PUT /users/{id}/role. Use PUT /users/{id}/password to change a password.',
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, example: 2, schema: new OA\Schema(type: 'integer'))],
        requestBody: new OA\RequestBody(required: true, content: new OA\JsonContent(ref: '#/components/schemas/UserInput')),
        responses: [
            new OA\Response(response: 200, description: 'Updated user', content: new OA\JsonContent(ref: '#/components/schemas/User')),
            new OA\Response(response: 403, description: 'Only the user or an admin may update this account', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 400, description: 'Invalid data, incorrect current password, or username/email already taken', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 404, description: 'User not found', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function putUsersById() {}

    #[OA\Put(
        path: '/users/{id}/password',
        security: [['bearerAuth' => []]],
        tags: ['users'],
        summary: 'Change your own password',
        description: 'Only the authenticated user may change their own password, including admins. The current password is verified and the new password is hashed server-side. Passwords and hashes are never returned.',
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, example: 2, schema: new OA\Schema(type: 'integer'))],
        requestBody: new OA\RequestBody(required: true, content: new OA\JsonContent(ref: '#/components/schemas/PasswordChangeInput')),
        responses: [
            new OA\Response(response: 200, description: 'Password changed; returned user contains no password or hash', content: new OA\JsonContent(ref: '#/components/schemas/User')),
            new OA\Response(response: 400, description: 'Current password is incorrect or new password does not meet requirements', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 401, description: 'Authentication required', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 403, description: 'Only the account owner may change its password', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 404, description: 'User not found', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function putUsersByIdPassword() {}

    #[OA\Put(
        path: '/users/{id}/role',
        security: [['bearerAuth' => []]],
        tags: ['users'],
        summary: 'Change the role of a user',
        description: 'Only admins may change roles. An admin cannot change their own role; the last admin cannot be demoted.',
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, example: 2, schema: new OA\Schema(type: 'integer'))],
        requestBody: new OA\RequestBody(required: true, content: new OA\JsonContent(ref: '#/components/schemas/RoleInput')),
        responses: [
            new OA\Response(response: 200, description: 'Updated user', content: new OA\JsonContent(ref: '#/components/schemas/User')),
            new OA\Response(response: 403, description: 'Admins cannot change their own role', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 400, description: 'Unknown role, or this is the last admin', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 404, description: 'User not found', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function putUsersByIdRole() {}

    #[OA\Delete(
        path: '/users/{id}',
        security: [['bearerAuth' => []]],
        tags: ['users'],
        summary: 'Delete a user',
        description: 'Users may delete themselves; admins may delete other users. Admins cannot delete their own account. Deleting a user cascades to their teams, team members and comments. The last admin cannot be deleted.',
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, example: 2, schema: new OA\Schema(type: 'integer'))],
        responses: [
            new OA\Response(response: 200, description: 'Deleted', content: new OA\JsonContent(ref: '#/components/schemas/Message')),
            new OA\Response(response: 400, description: 'This is the last admin', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 403, description: 'Only the user or an admin may delete this account; admins cannot delete themselves', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 404, description: 'User not found', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function deleteUsersById() {}
}