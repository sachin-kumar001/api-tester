<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\WorkspaceController;
use App\Http\Controllers\Api\SavedRequestController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/user', function (Request $request) {
        return $request->user();
    });
    Route::post('/logout', [AuthController::class, 'logout']);

    // Workspaces API
    Route::apiResource('workspaces', WorkspaceController::class);

    // Saved Requests API
    Route::post('workspaces/{workspace}/requests', [SavedRequestController::class, 'store']);
    Route::put('requests/{savedRequest}', [SavedRequestController::class, 'update']);
    Route::delete('requests/{savedRequest}', [SavedRequestController::class, 'destroy']);
});

