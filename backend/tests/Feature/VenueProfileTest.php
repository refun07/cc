<?php

namespace Tests\Feature;

use App\Models\CommunityCentre;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\TestCase;

class VenueProfileTest extends TestCase
{
    use RefreshDatabase;

    private function fixture(): array
    {
        $owner = User::factory()->create(['role' => 'owner', 'api_token' => Str::random(72)]);
        $centre = CommunityCentre::create(['owner_id' => $owner->id, 'name' => 'Photo Test Centre', 'slug' => Str::random(12), 'area' => 'Dhaka', 'capacity' => 500, 'base_price' => 10000, 'half_day_price' => 10000, 'full_day_price' => 30000, 'cover_image' => '/storage/original.jpg', 'status' => 'active']);

        return [$owner, $centre];
    }

    private function photo(): UploadedFile
    {
        return UploadedFile::fake()->createWithContent('venue.png', base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jZ1sAAAAASUVORK5CYII='));
    }

    public function test_cover_and_gallery_uploads_persist_reload_and_use_https_safe_paths(): void
    {
        Storage::fake('public');
        [$owner, $centre] = $this->fixture();
        $cover = $this->withToken($owner->api_token)->post('/api/owner/profile/cover', ['file' => $this->photo()], ['Accept' => 'application/json'])->assertOk()->json('url');
        $this->assertStringStartsWith('/storage/centres/', $cover);
        Storage::disk('public')->assertExists(substr($cover, 9));
        $this->assertSame($cover, $centre->fresh()->cover_image);
        $gallery = $this->withToken($owner->api_token)->post('/api/owner/profile/gallery', ['file' => $this->photo()], ['Accept' => 'application/json'])->assertCreated()->json('data');
        Storage::disk('public')->assertExists(substr($gallery['image_path'], 9));
        $this->withToken($owner->api_token)->getJson('/api/owner/profile')->assertOk()->assertJsonPath('data.cover_image', $cover)->assertJsonPath('data.images.0.image_path', $gallery['image_path']);
    }

    public function test_failed_image_validation_does_not_replace_existing_photo(): void
    {
        Storage::fake('public');
        [$owner, $centre] = $this->fixture();
        foreach ([UploadedFile::fake()->create('invalid.svg', 1, 'image/svg+xml'), UploadedFile::fake()->create('large.jpg', 5121, 'image/jpeg')] as $file) {
            $this->withToken($owner->api_token)->post('/api/owner/profile/cover', ['file' => $file], ['Accept' => 'application/json'])->assertUnprocessable()->assertJsonValidationErrors('file');
        }
        $this->assertSame('/storage/original.jpg', $centre->fresh()->cover_image);
        $this->assertCount(0, Storage::disk('public')->allFiles());
    }

    public function test_pasted_bilingual_description_round_trips_without_scripts_and_keeps_prices(): void
    {
        [$owner, $centre] = $this->fixture();
        $description = '<p>প্রথম লাইন: কমিউনিটি সেন্টার</p><p>Second line &amp; parking</p><script>alert(1)</script>';
        $this->withToken($owner->api_token)->patchJson('/api/owner/profile', ['description' => $description, 'morning_price' => 11000, 'evening_price' => 12000, 'full_day_price' => 30000])->assertOk();
        $expected = '<p>প্রথম লাইন: কমিউনিটি সেন্টার</p><p>Second line &amp; parking</p>';
        $this->withToken($owner->api_token)->getJson('/api/owner/profile')->assertOk()->assertJsonPath('data.description', $expected)->assertJsonPath('data.morning_price', '11000.00')->assertJsonPath('data.evening_price', '12000.00');
        $this->getJson('/api/centres/'.$centre->slug)->assertOk()->assertJsonPath('data.description', $expected)->assertJsonPath('data.full_day_price', 30000);
    }

    public function test_customers_cannot_upload_venue_photos(): void
    {
        $customer = User::factory()->create(['role' => 'customer', 'api_token' => Str::random(72)]);
        $this->withToken($customer->api_token)->post('/api/owner/profile/cover', ['file' => $this->photo()], ['Accept' => 'application/json'])->assertForbidden();
    }

    public function test_storage_failure_preserves_the_previous_cover(): void
    {
        [$owner, $centre] = $this->fixture();
        $disk = \Mockery::mock(\Illuminate\Contracts\Filesystem\Filesystem::class);
        $disk->shouldReceive('putFileAs')->once()->andReturn(false);
        Storage::shouldReceive('disk')->with('public')->andReturn($disk);
        $this->withToken($owner->api_token)->post('/api/owner/profile/cover', ['file' => $this->photo()], ['Accept' => 'application/json'])->assertStatus(503)->assertJsonPath('message', 'Could not store this photo. Please try again.');
        $this->assertSame('/storage/original.jpg', $centre->fresh()->cover_image);
    }
}
