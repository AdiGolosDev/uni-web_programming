<?php
use OpenApi\Attributes as OA;

class AuthPaths
{
    #[OA\Post(
        path: '/auth/register',
        security: [],
        tags: ['auth'],
        summary: 'Register a trainer account',
        requestBody: new OA\RequestBody(required: true, content: new OA\JsonContent(ref: '#/components/schemas/AuthRegisterInput')),
        responses: [
            new OA\Response(response: 201, description: 'Registered user and JWT', content: new OA\JsonContent(ref: '#/components/schemas/AuthResponse')),
            new OA\Response(response: 400, description: 'Invalid registration data', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function postAuthRegister() {}

    #[OA\Post(
        path: '/auth/login',
        security: [],
        tags: ['auth'],
        summary: 'Log in',
        requestBody: new OA\RequestBody(required: true, content: new OA\JsonContent(ref: '#/components/schemas/AuthLoginInput')),
        responses: [
            new OA\Response(response: 200, description: 'Authenticated user and JWT', content: new OA\JsonContent(ref: '#/components/schemas/AuthResponse')),
            new OA\Response(
                response: 401,
                description: 'Invalid credentials',
                content: new OA\JsonContent(
                    properties: [new OA\Property(property: 'error', type: 'string', example: 'Invalid email or password.')]
                )
            )
        ]
    )]
    public function postAuthLogin() {}

    #[OA\Get(
        path: '/auth/me',
        security: [['bearerAuth' => []]],
        tags: ['auth'],
        summary: 'Get the authenticated user',
        responses: [
            new OA\Response(response: 200, description: 'Current user', content: new OA\JsonContent(
                properties: [new OA\Property(property: 'user', ref: '#/components/schemas/User')]
            )),
            new OA\Response(response: 401, description: 'Missing or invalid token', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function getAuthMe() {}
}
