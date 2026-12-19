<?php
use OpenApi\Attributes as OA;

class CommentPaths
{
    #[OA\Get(
        path: '/comments',
        security: [['bearerAuth' => []]],
        tags: ['comments'],
        summary: 'List all comments',
        description: 'Admin-only overview. Public team comments can also be read through GET /teams/{id}/comments.',
        responses: [
            new OA\Response(response: 200, description: 'List of comments', content: new OA\JsonContent(type: 'array', items: new OA\Items(ref: '#/components/schemas/Comment'))),
            new OA\Response(response: 403, description: 'Admin role required', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function getComments() {}

    #[OA\Get(
        path: '/comments/{id}',
        security: [['bearerAuth' => []]],
        tags: ['comments'],
        summary: 'Get one comment',
        description: 'Readable under the same visibility rules as its team, including by admins for private teams.',
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, example: 1, schema: new OA\Schema(type: 'integer'))],
        responses: [
            new OA\Response(response: 200, description: 'The comment', content: new OA\JsonContent(ref: '#/components/schemas/Comment')),
            new OA\Response(response: 401, description: 'Authentication required for a private team', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 403, description: 'Private team belongs to another trainer', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 404, description: 'Comment not found', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function getCommentsById() {}

    #[OA\Post(
        path: '/comments',
        security: [['bearerAuth' => []]],
        tags: ['comments'],
        summary: 'Comment on a public team',
        description: 'The authenticated user is always the author; a user_id in the request is ignored.',
        requestBody: new OA\RequestBody(required: true, content: new OA\JsonContent(ref: '#/components/schemas/CommentInput')),
        responses: [
            new OA\Response(response: 201, description: 'Created comment', content: new OA\JsonContent(ref: '#/components/schemas/Comment')),
            new OA\Response(response: 400, description: 'Invalid data, unknown team or user, or the team is private', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function postComments() {}

    #[OA\Put(
        path: '/comments/{id}',
        security: [['bearerAuth' => []]],
        tags: ['comments'],
        summary: 'Edit the text of a comment',
        description: 'Only the comment author may edit it, including when the caller is an admin. Only the body changes; the team and the author stay the same.',
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, example: 1, schema: new OA\Schema(type: 'integer'))],
        requestBody: new OA\RequestBody(required: true, content: new OA\JsonContent(ref: '#/components/schemas/CommentInput')),
        responses: [
            new OA\Response(response: 200, description: 'Updated comment', content: new OA\JsonContent(ref: '#/components/schemas/Comment')),
            new OA\Response(response: 400, description: 'Invalid data', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 403, description: 'Only the comment author may edit it', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 404, description: 'Comment not found', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function putCommentsById() {}

    #[OA\Delete(
        path: '/comments/{id}',
        security: [['bearerAuth' => []]],
        tags: ['comments'],
        summary: 'Delete a comment',
        description: 'The author may delete their own comment; admins may delete any comment.',
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, example: 1, schema: new OA\Schema(type: 'integer'))],
        responses: [
            new OA\Response(response: 200, description: 'Deleted', content: new OA\JsonContent(ref: '#/components/schemas/Message')),
            new OA\Response(response: 403, description: 'Only the author or an admin may delete this comment', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 404, description: 'Comment not found', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function deleteCommentsById() {}
}