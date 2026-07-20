<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Workspace;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class WorkspaceController extends Controller
{
    public function index()
    {
        $workspaces = Auth::user()->workspaces()->with('savedRequests')->get();
        return response()->json($workspaces);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
        ]);

        $workspace = Auth::user()->workspaces()->create($validated);
        return response()->json($workspace->load('savedRequests'), 201);
    }

    public function show(Workspace $workspace)
    {
        if ($workspace->user_id !== Auth::id()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        return response()->json($workspace->load('savedRequests'));
    }

    public function update(Request $request, Workspace $workspace)
    {
        if ($workspace->user_id !== Auth::id()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
        ]);

        $workspace->update($validated);
        return response()->json($workspace->load('savedRequests'));
    }

    public function destroy(Workspace $workspace)
    {
        if ($workspace->user_id !== Auth::id()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $workspace->delete();
        return response()->json(['message' => 'Workspace deleted successfully']);
    }
}
