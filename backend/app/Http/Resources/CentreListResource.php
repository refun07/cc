<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class CentreListResource extends JsonResource
{
    public function toArray($request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'area' => $this->area,
            'capacity' => $this->capacity,
            'starting_price' => (float) min($this->resource->sessionPrice('half_day_morning'), $this->resource->sessionPrice('half_day_evening'), $this->full_day_price),
            'half_day_price' => (float) $this->half_day_price,
            'morning_price' => $this->resource->sessionPrice('half_day_morning'),
            'evening_price' => $this->resource->sessionPrice('half_day_evening'),
            'full_day_price' => (float) $this->full_day_price,
            'rating' => (float) $this->rating,
            'is_verified' => (bool) $this->is_verified,
            'cover_image' => $this->cover_image,
            'images' => $this->whenLoaded('images', fn () => $this->images->pluck('image_path')->values()),
            'facilities' => $this->whenLoaded('facilities', fn () => $this->facilities->pluck('name')),
        ];
    }
}
