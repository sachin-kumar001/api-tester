<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Workspace;
use App\Models\SavedRequest;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class SavedRequestController extends Controller
{
    public function store(Request $request, Workspace $workspace)
    {
        if ($workspace->user_id !== Auth::id()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'method' => 'required|string',
            'url' => 'required|string',
            'headers' => 'nullable|array',
            'params' => 'nullable|array',
            'body' => 'nullable|string',
            'description' => 'nullable|string',
        ]);

        $savedRequest = $workspace->savedRequests()->create($validated);
        return response()->json($savedRequest, 201);
    }

    public function update(Request $request, SavedRequest $savedRequest)
    {
        $workspace = $savedRequest->workspace;
        if ($workspace->user_id !== Auth::id()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'method' => 'required|string',
            'url' => 'required|string',
            'headers' => 'nullable|array',
            'params' => 'nullable|array',
            'body' => 'nullable|string',
            'description' => 'nullable|string',
        ]);

        $savedRequest->update($validated);
        return response()->json($savedRequest);
    }

    public function destroy(SavedRequest $savedRequest)
    {
        $workspace = $savedRequest->workspace;
        if ($workspace->user_id !== Auth::id()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $savedRequest->delete();
        return response()->json(['message' => 'Saved request deleted successfully']);
    }
}
