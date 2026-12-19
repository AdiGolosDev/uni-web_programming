<?php

Flight::route('GET /users', function () {
    Flight::json(Flight::user_service()->get_all());
})->addMiddleware(new AuthMiddleware())->addMiddleware(new RoleMiddleware(['admin']));

Flight::route('GET /users/@id:[0-9]+', function ($id) {
    Flight::json(Flight::user_service()->get_by_id($id, Flight::get('current_user')));
})->addMiddleware(new AuthMiddleware());

Flight::route('GET /users/@id:[0-9]+/profile', function ($id) {
    Flight::json(Flight::user_service()->get_profile($id, Flight::get('current_user')));
})->addMiddleware(new AuthMiddleware());

Flight::route('GET /users/@id:[0-9]+/teams', function ($id) {
    Flight::json(Flight::team_service()->get_by_user($id, Flight::get('current_user')));
})->addMiddleware(new AuthMiddleware());

Flight::route('GET /users/@id:[0-9]+/comments', function ($id) {
    Flight::json(Flight::comment_service()->get_by_user($id, Flight::get('current_user')));
})->addMiddleware(new AuthMiddleware());

Flight::route('PUT /users/@id:[0-9]+/password', function ($id) {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::user_service()->change_password($id, $data, Flight::get('current_user')));
})->addMiddleware(new AuthMiddleware());

Flight::route('POST /users', function () {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::user_service()->add($data), 201);
})->addMiddleware(new AuthMiddleware())->addMiddleware(new RoleMiddleware(['admin']));

Flight::route('PUT /users/@id:[0-9]+', function ($id) {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::user_service()->update($data, $id, Flight::get('current_user')));
})->addMiddleware(new AuthMiddleware());

Flight::route('PUT /users/@id:[0-9]+/role', function ($id) {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::user_service()->change_role($id, $data['role'] ?? null, Flight::get('current_user')));
})->addMiddleware(new AuthMiddleware())->addMiddleware(new RoleMiddleware(['admin']));

Flight::route('DELETE /users/@id:[0-9]+', function ($id) {
    Flight::user_service()->delete($id, Flight::get('current_user'));
    Flight::json(['message' => 'User deleted.']);
})->addMiddleware(new AuthMiddleware());