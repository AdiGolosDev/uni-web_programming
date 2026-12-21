<?php

Flight::route('GET /team-members', function () {
    Flight::json(Flight::team_member_service()->get_all());
})->addMiddleware(new AuthMiddleware())->addMiddleware(new RoleMiddleware(['admin']));

Flight::route('GET /team-members/@id:[0-9]+', function ($id) {
    Flight::json(Flight::team_member_service()->get_by_id($id, Flight::get('current_user')));
})->addMiddleware(new AuthMiddleware())->addMiddleware(new RoleMiddleware(['trainer', 'admin']));

Flight::route('POST /team-members', function () {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::team_member_service()->add($data, Flight::get('current_user')), 201);
})->addMiddleware(new AuthMiddleware())->addMiddleware(new RoleMiddleware(['trainer', 'admin']));

Flight::route('PUT /team-members/@id:[0-9]+', function ($id) {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::team_member_service()->update($data, $id, Flight::get('current_user')));
})->addMiddleware(new AuthMiddleware())->addMiddleware(new RoleMiddleware(['trainer', 'admin']));

Flight::route('DELETE /team-members/@id:[0-9]+', function ($id) {
    Flight::team_member_service()->delete($id, Flight::get('current_user'));
    Flight::json(['message' => 'Team member deleted.']);
})->addMiddleware(new AuthMiddleware())->addMiddleware(new RoleMiddleware(['trainer', 'admin']));