const API_URL = '/api/';

async function request(path, options = {}) {
    const hasBody = options.body !== undefined;

    const response = await fetch(`${API_URL}${path}`, {
        credentials: 'include',
        ...options,
        headers: {
            ...(hasBody ? { 'Content-Type': 'application/json' } : {}),
            ...options.headers,
        },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            data.error || `Request failed (${response.status})`
        );
    }

    return data;
}

export const api = {
    get: (path) => request(path),

    post: (path, body) =>
        request(path, {
            method: 'POST',
            body: JSON.stringify(body),
        }),

    put: (path, body) =>
        request(path, {
            method: 'PUT',
            body: JSON.stringify(body),
        }),

    del: (path) =>
        request(path, {
            method: 'DELETE',
        }),
};