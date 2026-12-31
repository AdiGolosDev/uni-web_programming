<?php
use OpenApi\Attributes as OA;

class TeamPaths
{
    #[OA\Get(
        path: '/teams',
        security: [['bearerAuth' => []]],
        tags: ['teams'],
        summary: 'List all teams, public and private',
        description: 'Admin-only overview of every team. Public pages should use /teams/public; trainers should use /users/{id}/teams for their own teams.',
        responses: [
            new OA\Response(response: 200, description: 'List of teams', content: new OA\JsonContent(type: 'array', items: new OA\Items(ref: '#/components/schemas/Team'))),
            new OA\Response(response: 403, description: 'Admin role required', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function getTeams() {}

    #[OA\Get(
        path: '/teams/public',
        security: [['bearerAuth' => []], []],
        tags: ['teams'],
        summary: 'Public teams (the "Public teams" tab)',
        parameters: [
            new OA\Parameter(name: 'limit', in: 'query', required: false, example: 20, schema: new OA\Schema(type: 'integer', minimum: 1, maximum: 100, default: 20)),
            new OA\Parameter(name: 'offset', in: 'query', required: false, example: 0, schema: new OA\Schema(type: 'integer', minimum: 0, default: 0))
        ],
        responses: [
            new OA\Response(response: 200, description: 'Public teams with their members, newest first', content: new OA\JsonContent(type: 'array', items: new OA\Items(ref: '#/components/schemas/TeamWithMembers'))),
            new OA\Response(response: 400, description: 'Invalid limit or offset', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function getTeamsPublic() {}

    #[OA\Get(
        path: '/teams/{id}',
        security: [['bearerAuth' => []], []],
        tags: ['teams'],
        summary: 'Get one team (with owner username and game name)',
        description: 'Public teams are visible to everyone. Private teams are visible to their owner and admins.',
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, example: 1, schema: new OA\Schema(type: 'integer'))],
        responses: [
            new OA\Response(response: 200, description: 'The team', content: new OA\JsonContent(ref: '#/components/schemas/Team')),
            new OA\Response(response: 401, description: 'Authentication required for a private team', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 403, description: 'Private team belongs to another trainer', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 404, description: 'Team not found', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function getTeamsById() {}

    #[OA\Get(
        path: '/teams/{id}/analysis',
        security: [['bearerAuth' => []], []],
        tags: ['teams', 'analysis'],
        summary: 'Analyze team type weaknesses',
        description: 'Visible under the same rules as the team. Each attacking type reports member counts and its strongest multiplier. Empty teams have zero counts, null strongest multipliers, and no warnings.',
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, example: 1, schema: new OA\Schema(type: 'integer'))],
        responses: [
            new OA\Response(response: 200, description: 'Team weakness analysis', content: new OA\JsonContent(ref: '#/components/schemas/TeamAnalysis')),
            new OA\Response(response: 401, description: 'Authentication required for a private team', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 403, description: 'Private team belongs to another trainer', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 404, description: 'Team not found', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function getTeamsByIdAnalysis() {}

    #[OA\Get(
        path: '/teams/{id}/members',
        security: [['bearerAuth' => []], []],
        tags: ['teams', 'team members'],
        summary: 'Members of a team with Pokémon details, ordered by slot',
        description: 'Readable under the same visibility rules as the team, including by admins for private teams.',
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, example: 1, schema: new OA\Schema(type: 'integer'))],
        responses: [
            new OA\Response(response: 200, description: 'The members', content: new OA\JsonContent(type: 'array', items: new OA\Items(ref: '#/components/schemas/TeamMemberDetail'))),
            new OA\Response(response: 401, description: 'Authentication required for a private team', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 403, description: 'Private team belongs to another trainer', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 404, description: 'Team not found', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function getTeamsByIdMembers() {}

    #[OA\Get(
        path: '/teams/{id}/comments',
        security: [['bearerAuth' => []], []],
        tags: ['teams', 'comments'],
        summary: 'Comments under a team, oldest first',
        description: 'Readable under the same visibility rules as the team, including by admins for private teams.',
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, example: 1, schema: new OA\Schema(type: 'integer'))],
        responses: [
            new OA\Response(response: 200, description: 'The comments with the author\'s username', content: new OA\JsonContent(type: 'array', items: new OA\Items(ref: '#/components/schemas/CommentWithAuthor'))),
            new OA\Response(response: 401, description: 'Authentication required for a private team', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 403, description: 'Private team belongs to another trainer', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 404, description: 'Team not found', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function getTeamsByIdComments() {}

    #[OA\Post(
        path: '/teams/{id}/members/swap',
        security: [['bearerAuth' => []]],
        tags: ['teams', 'team members'],
        summary: 'Swap the Pokémon in two slots',
        description: 'Only the team owner may swap slots; this applies to admins as well. Both slots must contain a Pokémon. Reload the member list afterwards: the Pokémon exchange rows, so row ids now belong to the other Pokémon.',
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, example: 1, schema: new OA\Schema(type: 'integer'))],
        requestBody: new OA\RequestBody(required: true, content: new OA\JsonContent(ref: '#/components/schemas/SwapInput')),
        responses: [
            new OA\Response(response: 200, description: 'The members in their new order', content: new OA\JsonContent(type: 'array', items: new OA\Items(ref: '#/components/schemas/TeamMemberDetail'))),
            new OA\Response(response: 400, description: 'Same slot twice, slot out of range, or an empty slot', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 403, description: 'Only the team owner may make changes', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 404, description: 'Team not found', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function postTeamsByIdMembersSwap() {}

    #[OA\Post(
        path: '/teams',
        security: [['bearerAuth' => []]],
        tags: ['teams'],
        summary: 'Create a team with 1 to 6 members',
        description: 'The authenticated user is always the owner; a user_id in the request is ignored. The team and members are created atomically. Every Pokémon must be available in the selected game.',
        requestBody: new OA\RequestBody(required: true, content: new OA\JsonContent(ref: '#/components/schemas/TeamCreateInput')),
        responses: [
            new OA\Response(response: 201, description: 'Created team with members', content: new OA\JsonContent(ref: '#/components/schemas/Team')),
            new OA\Response(response: 400, description: 'Invalid team data, member count, Pokémon, slot, or generation', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function postTeams() {}

    #[OA\Put(
        path: '/teams/{id}',
        security: [['bearerAuth' => []]],
        tags: ['teams'],
        summary: 'Update a team (send all required fields)',
        description: 'Only the team owner may edit it, including when the caller is an admin. The owner never changes. Switching to another game is refused if a member is too new for it.',
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, example: 1, schema: new OA\Schema(type: 'integer'))],
        requestBody: new OA\RequestBody(required: true, content: new OA\JsonContent(ref: '#/components/schemas/TeamInput')),
        responses: [
            new OA\Response(response: 200, description: 'Updated team', content: new OA\JsonContent(ref: '#/components/schemas/Team')),
            new OA\Response(response: 400, description: 'Invalid data, or members too new for the chosen game', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 403, description: 'Only the team owner may edit this team', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 404, description: 'Team not found', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function putTeamsById() {}

    #[OA\Delete(
        path: '/teams/{id}',
        security: [['bearerAuth' => []]],
        tags: ['teams'],
        summary: 'Delete a team',
        description: 'Also deletes its members and comments. Owners can delete their own teams; admins can delete any team.',
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, example: 1, schema: new OA\Schema(type: 'integer'))],
        responses: [
            new OA\Response(response: 200, description: 'Deleted', content: new OA\JsonContent(ref: '#/components/schemas/Message')),
            new OA\Response(response: 403, description: 'Only the owner or an admin may delete this team', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 404, description: 'Team not found', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function deleteTeamsById() {}
}