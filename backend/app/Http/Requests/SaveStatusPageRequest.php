<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SaveStatusPageRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        // Checked before validation, so a second create gets 409 rather than "slug taken"
        if ($this->isMethod('POST') && $this->user()->statusPage()->exists()) {
            abort(409, 'You already have a status page.');
        }

        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:100'],
            'slug' => [
                'required', 'string', 'between:3,40', 'regex:/^[a-z0-9]+(-[a-z0-9]+)*$/',
                Rule::unique('status_pages', 'slug')->ignore($this->user()->statusPage?->id),
            ],
            'description' => ['nullable', 'string', 'max:500'],
            'is_published' => ['required', 'boolean'],
            'monitors' => ['present', 'array', 'max:100'],
            'monitors.*.id' => [
                'required', 'integer', 'distinct',
                Rule::exists('monitors', 'id')->where('user_id', $this->user()->id),
            ],
            'monitors.*.display_name' => ['nullable', 'string', 'max:100'],
        ];
    }

    public function messages(): array
    {
        return [
            'slug.regex' => 'Use lowercase letters and digits, separated by single dashes.',
            'slug.unique' => 'This address is already taken.',
            'monitors.*.id.exists' => 'Pick one of your own monitors.',
        ];
    }

    /** @return array<string, mixed> */
    public function pageAttributes(): array
    {
        return $this->safe()->only(['title', 'slug', 'description', 'is_published']);
    }

    /** @return array<int, array{display_name: ?string, position: int}> monitor id => pivot columns */
    public function monitorsToSync(): array
    {
        return collect($this->validated('monitors'))
            ->values()
            ->mapWithKeys(fn (array $monitor, int $position) => [
                $monitor['id'] => ['display_name' => $monitor['display_name'] ?? null, 'position' => $position],
            ])
            ->all();
    }
}
