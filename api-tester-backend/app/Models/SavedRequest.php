<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SavedRequest extends Model
{
    use HasFactory;

    protected $fillable = [
        'workspace_id',
        'name',
        'method',
        'url',
        'headers',
        'params',
        'body',
        'description'
    ];

    protected $casts = [
        'headers' => 'array',
        'params' => 'array',
    ];

    public function workspace()
    {
        return $this->belongsTo(Workspace::class);
    }
}
