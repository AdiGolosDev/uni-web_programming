<?php
use OpenApi\Attributes as OA;

class TeamMemberPaths
{
    #[OA\Get(
        path: '/team-members',
        security: [['bearerAuth' => []]],
        tags: ['team members'],
        summary: 'List all team members of all teams',
        description: 'Admin-only overview. Team owners and admins can read members through GET /teams/{id}/members.',
        responses: [
            new OA\Response(response: 200, description: 'List of team members', content: new OA\JsonContent(type: 'array', items: new OA\Items(ref: '#/components/schemas/TeamMember'))),
            new OA\Response(response: 403, description: 'Admin role required', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function getTeamMembers() {}

    #[OA\Get(
        path: '/team-members/{id}',
        security: [['bearerAuth' => []]],
        tags: ['team members'],
        summary: 'Get one team member',
        description: 'Readable under the same visibility rules as its team, including by admins for private teams.',
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, example: 1, schema: new OA\Schema(type: 'integer'))],
        responses: [
            new OA\Response(response: 200, description: 'The team member', content: new OA\JsonContent(ref: '#/components/schemas/TeamMember')),
            new OA\Response(response: 401, description: 'Authentication required for a private team', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 403, description: 'Private team belongs to another trainer', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 404, description: 'Team member not found', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function getTeamMembersById() {}

    #[OA\Post(
        path: '/team-members',
        security: [['bearerAuth' => []]],
        tags: ['team members'],
        summary: 'Add a Pokémon to a team',
        description: 'Only the team owner may add members, including when the caller is an admin. The Pokémon must not be newer than the team\'s game. Without a slot, the first free slot is used. The same Pokémon may appear in several slots.',
        requestBody: new OA\RequestBody(required: true, content: new OA\JsonContent(ref: '#/components/schemas/TeamMemberInput')),
        responses: [
            new OA\Response(response: 201, description: 'Created team member', content: new OA\JsonContent(ref: '#/components/schemas/TeamMember')),
            new OA\Response(response: 400, description: 'Invalid data, Pokémon too new for the game, slot taken, or the team is full', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 403, description: 'Only the team owner may add members', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function postTeamMembers() {}

    #[OA\Put(
        path: '/team-members/{id}',
        security: [['bearerAuth' => []]],
        tags: ['team members'],
        summary: 'Change a member without moving it to another team',
        description: 'Only the team owner may edit a member, including when the caller is an admin. Members can never be moved to another team. To exchange two slots, use POST /teams/{id}/members/swap.',
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, example: 1, schema: new OA\Schema(type: 'integer'))],
        requestBody: new OA\RequestBody(required: true, content: new OA\JsonContent(ref: '#/components/schemas/TeamMemberInput')),
        responses: [
            new OA\Response(response: 200, description: 'Updated team member', content: new OA\JsonContent(ref: '#/components/schemas/TeamMember')),
            new OA\Response(response: 400, description: 'Invalid data, Pokémon too new for the game, or slot taken', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 403, description: 'Not the owner, or a request attempted to move the member', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 404, description: 'Team member not found', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function putTeamMembersById() {}

    #[OA\Delete(
        path: '/team-members/{id}',
        security: [['bearerAuth' => []]],
        tags: ['team members'],
        summary: 'Remove a Pokémon, keeping at least one team member',
        description: 'Only the team owner may remove members, including when the caller is an admin.',
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, example: 1, schema: new OA\Schema(type: 'integer'))],
        responses: [
            new OA\Response(response: 200, description: 'Deleted', content: new OA\JsonContent(ref: '#/components/schemas/Message')),
            new OA\Response(response: 400, description: 'A team must contain at least one Pokémon', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 403, description: 'Only the team owner may remove members', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 404, description: 'Team member not found', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function deleteTeamMembersById() {}
}