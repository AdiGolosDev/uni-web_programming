<?php

Flight::route('GET /comments', function () {
    Flight::json(Flight::comment_service()->get_all());
})->addMiddleware(new AuthMiddleware())->addMiddleware(new RoleMiddleware(['admin']));

Flight::route('GET /comments/@id:[0-9]+', function ($id) {
    Flight::json(Flight::comment_service()->get_by_id($id, Flight::get('current_user')));
})->addMiddleware(new AuthMiddleware())->addMiddleware(new RoleMiddleware(['trainer', 'admin']));

Flight::route('POST /comments', function () {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::comment_service()->add($data, Flight::get('current_user')), 201);
})->addMiddleware(new AuthMiddleware())->addMiddleware(new RoleMiddleware(['trainer', 'admin']));

Flight::route('PUT /comments/@id:[0-9]+', function ($id) {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::comment_service()->update($data, $id, Flight::get('current_user')));
})->addMiddleware(new AuthMiddleware())->addMiddleware(new RoleMiddleware(['trainer', 'admin']));

Flight::route('DELETE /comments/@id:[0-9]+', function ($id) {
    Flight::comment_service()->delete($id, Flight::get('current_user'));
    Flight::json(['message' => 'Comment deleted.']);
})->addMiddleware(new AuthMiddleware())->addMiddleware(new RoleMiddleware(['trainer', 'admin']));