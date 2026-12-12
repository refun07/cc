<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\TestCase;

class ProfilePhotoTest extends TestCase
{
    use RefreshDatabase;

    public function test_photo_upload_reload_replace_is_private_and_never_changes_identity(): void
    {
        Storage::fake('local');
        $user = User::factory()->create(['api_token' => Str::random(72), 'nid_number' => '3216549870']);
        $this->withToken($user->api_token)->postJson('/api/auth/profile/photo', ['file' => UploadedFile::fake()->image('photo.png', 200, 200)])
            ->assertOk()->assertJsonPath('user.has_profile_photo', true)->assertJsonMissingPath('user.profile_photo_path');
        $old = $user->fresh()->profile_photo_path;
        Storage::disk('local')->assertExists($old);
        $this->assertSame('3216549870', $user->fresh()->nid_number);
        $this->getJson('/api/auth/me')->assertOk()->assertJsonPath('user.has_profile_photo', true);
        $this->get('/api/auth/profile/photo')->assertOk()->assertHeader('X-Content-Type-Options', 'nosniff');
        $this->postJson('/api/auth/profile/photo', ['file' => UploadedFile::fake()->image('new.png', 300, 300)])->assertOk();
        Storage::disk('local')->assertMissing($old);
        Storage::disk('local')->assertExists($user->fresh()->profile_photo_path);
        $other = User::factory()->create(['api_token' => Str::random(72)]);
        $this->withToken($other->api_token)->get('/api/auth/profile/photo?user_id='.$user->id)->assertNotFound();
        $this->withHeader('Authorization', '')->getJson('/api/auth/profile/photo')->assertUnauthorized();
    }

    public function test_invalid_files_cannot_replace_existing_photo_or_edit_other_profiles(): void
    {
        Storage::fake('local');
        $user = User::factory()->create(['api_token' => Str::random(72)]);
        $other = User::factory()->create();
        $this->withToken($user->api_token)->postJson('/api/auth/profile/photo', ['file' => UploadedFile::fake()->image('ok.jpg', 100, 100), 'user_id' => $other->id])->assertOk();
        $old = $user->fresh()->profile_photo_path;
        foreach ([UploadedFile::fake()->create('bad.svg', 1, 'image/svg+xml'), UploadedFile::fake()->image('tiny.png', 10, 10), UploadedFile::fake()->image('huge.png', 100, 100)->size(1100)] as $file) {
            $this->postJson('/api/auth/profile/photo', ['file' => $file])->assertUnprocessable()->assertJsonValidationErrors('file');
            $this->assertSame($old, $user->fresh()->profile_photo_path);
        }
        $this->assertNull($other->fresh()->profile_photo_path);
        $this->assertDatabaseCount('identity_documents', 0);
    }

    public function test_storage_failure_preserves_the_existing_photo_and_account(): void
    {
        $user = User::factory()->create(['api_token' => Str::random(72)]);
        $user->forceFill(['profile_photo_path' => 'profile-photos/'.$user->id.'/old.jpg'])->save();
        $disk = \Mockery::mock(\Illuminate\Filesystem\FilesystemAdapter::class);
        $disk->shouldReceive('put')->once()->andReturn(false);
        $disk->shouldReceive('delete')->once()->andReturn(true);
        Storage::shouldReceive('disk')->with('local')->andReturn($disk);
        $this->withToken($user->api_token)->postJson('/api/auth/profile/photo', ['file' => UploadedFile::fake()->image('photo.jpg', 100, 100)])->assertStatus(503);
        $this->assertSame('profile-photos/'.$user->id.'/old.jpg', $user->fresh()->profile_photo_path);
    }
}
