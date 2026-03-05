async function request(endpoint, options = {}) {
  const { method = 'GET', body, ...customOptions } = options;

  const headers = {
    'Content-Type': 'application/json',
    ...customOptions.headers,
  };

  const config = {
    method,
    headers,
    ...customOptions,
  };

  if (body) {
    config.body = JSON.stringify(body);
  }

  const response = await fetch(endpoint, config);

  if (!response.ok) {
    let errorMessage = `Request failed: ${response.status} ${response.statusText}`;
    try {
      const errorData = await response.json();
      if (errorData.error) errorMessage = errorData.error;
    } catch (e) {
      // Ignore JSON parse error and use default message
    }
    throw new Error(errorMessage);
  }

  return response.json();
}

export async function listGames() {
  return request('/api/games');
}

export async function createGame() {
  return request('/api/games', { method: 'POST' });
}

export async function uploadAsset(gameId, assetType, base64Image) {
  return request(`/api/games/${gameId}/asset`, {
    method: 'POST',
    body: {
      assetType,
      imageData: base64Image,
    },
  });
}

export async function saveMetadata(gameId, metadata) {
  return request(`/api/games/${gameId}/metadata`, {
    method: 'POST',
    body: metadata,
  });
}

export async function getGameInfo(gameId) {
  return request(`/api/games/${gameId}`);
}

export async function enhanceGameAssets(gameId, options = {}) {
  const { backgroundRemoval = 'threshold', threshold = 245, featherRadius = 2 } = options;

  return request(`/api/games/${gameId}/enhance`, {
    method: 'POST',
    body: { backgroundRemoval, threshold, featherRadius },
  });
}

export async function removeBackground(imageData, threshold = 240, featherRadius = 2) {
  const data = await request('/api/background-removal/test', {
    method: 'POST',
    body: { imageData, threshold, featherRadius },
  });
  return { result: data.result, mask: data.mask, feathered: data.feathered };
}
