<?php

Flight::route('GET /comments', function () {
    Flight::json(Flight::comment_service()->get_all());
})->addMiddleware(new AuthMiddleware())->addMiddleware(new RoleMiddleware(['admin']));

Flight::route('GET /comments/@id:[0-9]+', function ($id) {
    Flight::json(Flight::comment_service()->get_by_id($id));
})->addMiddleware(new AuthMiddleware())->addMiddleware(new RoleMiddleware(['trainer', 'admin']));

Flight::route('POST /comments', function () {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::comment_service()->add($data), 201);
})->addMiddleware(new AuthMiddleware())->addMiddleware(new RoleMiddleware(['trainer', 'admin']));

Flight::route('PUT /comments/@id:[0-9]+', function ($id) {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::comment_service()->update($data, $id));
})->addMiddleware(new AuthMiddleware())->addMiddleware(new RoleMiddleware(['trainer', 'admin']));

Flight::route('DELETE /comments/@id:[0-9]+', function ($id) {
    Flight::comment_service()->delete($id);
    Flight::json(['message' => 'Comment deleted.']);
})->addMiddleware(new AuthMiddleware())->addMiddleware(new RoleMiddleware(['trainer', 'admin']));