<?php

Flight::route('GET /teams', function () {
    Flight::json(Flight::team_service()->get_all());
})->addMiddleware(new AuthMiddleware())->addMiddleware(new RoleMiddleware(['admin']));

Flight::route('GET /teams/public', function () {
    $query = Flight::request()->query;
    Flight::json(Flight::team_service()->get_public($query['limit'] ?? 20, $query['offset'] ?? 0));
})->addMiddleware(new OptionalAuthMiddleware());

Flight::route('GET /teams/@id:[0-9]+', function ($id) {
    Flight::json(Flight::team_service()->get_by_id($id, Flight::get('current_user')));
})->addMiddleware(new OptionalAuthMiddleware());

Flight::route('GET /teams/@id:[0-9]+/analysis', function ($id) {
    Flight::json(Flight::team_service()->get_analysis($id, Flight::get('current_user')));
})->addMiddleware(new OptionalAuthMiddleware());

Flight::route('GET /teams/@id:[0-9]+/members', function ($id) {
    Flight::json(Flight::team_member_service()->get_by_team($id, Flight::get('current_user')));
})->addMiddleware(new OptionalAuthMiddleware());

Flight::route('GET /teams/@id:[0-9]+/comments', function ($id) {
    Flight::json(Flight::comment_service()->get_by_team($id, Flight::get('current_user')));
})->addMiddleware(new OptionalAuthMiddleware());

Flight::route('POST /teams/@id:[0-9]+/members/swap', function ($id) {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::team_member_service()->swap_slots($id, $data['slot_a'] ?? null, $data['slot_b'] ?? null, Flight::get('current_user')));
})->addMiddleware(new AuthMiddleware())->addMiddleware(new RoleMiddleware(['trainer', 'admin']));

Flight::route('POST /teams', function () {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::team_service()->add($data, Flight::get('current_user')), 201);
})->addMiddleware(new AuthMiddleware())->addMiddleware(new RoleMiddleware(['trainer', 'admin']));

Flight::route('PUT /teams/@id:[0-9]+', function ($id) {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::team_service()->update($data, $id, Flight::get('current_user')));
})->addMiddleware(new AuthMiddleware())->addMiddleware(new RoleMiddleware(['trainer', 'admin']));

Flight::route('DELETE /teams/@id:[0-9]+', function ($id) {
    Flight::team_service()->delete($id, Flight::get('current_user'));
    Flight::json(['message' => 'Team deleted.']);
})->addMiddleware(new AuthMiddleware())->addMiddleware(new RoleMiddleware(['trainer', 'admin']));