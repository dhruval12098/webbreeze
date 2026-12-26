/**
 * API Client Utility Functions
 * Provides helper functions for making API calls to our backend
 */

/**
 * Generic API call function
 * @param {string} url - The API endpoint URL
 * @param {string} method - HTTP method (GET, POST, PUT, DELETE)
 * @param {object} data - Data to send with the request (for POST/PUT)
 * @param {object} headers - Additional headers to include
 * @returns {Promise<object>} - The response data
 */
async function apiCall(url, method = 'GET', data = null, headers = {}) {
  // Ensure we're using the correct base URL for API calls
  const apiUrl = url.startsWith('/') ? url : `/${url}`;
  
  // The browser sets its own header for forms with files
  const isForm = data instanceof FormData;
  const finalHeaders = {
    ...(isForm ? {} : { 'Content-Type': 'application/json' }),
    ...headers
  };
  
  const config = {
    method,
    headers: finalHeaders
  };

  if (data) {
    config.body = isForm ? data : JSON.stringify(data);
  }

  try {
    const response = await fetch(apiUrl, config);
    
    // Handle different response status codes
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
    }
    
    // For DELETE requests or responses with no content
    if (response.status === 204) {
      return {};
    }
    
    // Try to parse JSON, but handle cases where there might be no content
    const responseData = await response.json().catch(() => ({}));
    return responseData;
  } catch (error) {
    console.error(`API call failed for ${apiUrl}:`, error.message);
    throw error;
  }
}

/**
 * Reads a list that the server hands out in pages (server/list.js), page after page
 */
export async function loadAll(url) {
  const rows = new Map(); // by id, because a new row moves the others one place while we are reading
  for (let page = 1, more = true; more; page++) {
    const result = await apiCall(`${url}?page=${page}`);
    result.data.forEach((row) => rows.set(row.id, row));
    more = result.more;
  }
  return [...rows.values()];
}

/**
 * Room API functions
 */
export const roomApi = {
  // Get all rooms
  getAll: () => apiCall('/api/rooms', 'GET', null),
  
  // Get a specific room by ID
  getById: (id) => apiCall(`/api/rooms/${id}`, 'GET', null),
  
  // Create a new room
  create: (roomData) => apiCall('/api/rooms', 'POST', roomData),
  
  // Update a room by ID
  update: (id, roomData) => apiCall(`/api/rooms/${id}`, 'PUT', roomData),
  
  // Delete a room by ID
  delete: (id) => apiCall(`/api/rooms/${id}`, 'DELETE', null)
};

/**
 * Hero Section API functions
 */
export const heroSectionApi = {
  // Get hero section data
  get: () => apiCall('/api/hero-section', 'GET', null),
  
  // Update hero section data
  update: (data) => apiCall('/api/hero-section', 'POST', data)
};

/**
 * Nearby Places API functions
 */
export const nearbyPlacesApi = {
  // Get all nearby places
  getAll: () => apiCall('/api/nearby-places', 'GET', null),
  
  // Get a specific nearby place by ID
  getById: (id) => apiCall(`/api/nearby-places/${id}`, 'GET', null),
  
  // Create a new nearby place
  create: (placeData) => apiCall('/api/nearby-places', 'POST', placeData),
  
  // Update a nearby place by ID
  update: (id, placeData) => apiCall(`/api/nearby-places/${id}`, 'PUT', placeData),
  
  // Delete a nearby place by ID
  delete: (id) => apiCall(`/api/nearby-places/${id}`, 'DELETE', null)
};

/**
 * About text API functions
 */
export const aboutTextApi = {
  // Get the text at the top of the About page
  get: () => apiCall('/api/about-text')
};

/**
 * Our Story API functions
 */
export const ourStoryApi = {
  // Get our story section data
  get: () => apiCall('/api/our-story', 'GET', null),
  
  // Update our story section data
  update: (data) => apiCall('/api/our-story', 'POST', data)
};

/**
 * Meet Host API functions
 */
export const meetHostApi = {
  // Get meet host section data
  get: () => apiCall('/api/meet-host', 'GET', null),
  
  // Update meet host section data
  update: (data) => apiCall('/api/meet-host', 'POST', data)
};

/**
 * Guest Reviews API functions
 */
export const guestReviewsApi = {
  // Get the newest guest reviews
  getAll: () => apiCall('/api/guest-reviews'),
  
  // Create a new guest review, with an optional photo file
  create: (reviewData, photo = null) => {
    if (!photo) return apiCall('/api/guest-reviews', 'POST', reviewData);
    const form = new FormData();
    for (const [name, value] of Object.entries(reviewData)) form.append(name, value);
    form.append('photo', photo);
    return apiCall('/api/guest-reviews', 'POST', form);
  },
  
  // Delete a guest review by ID
  delete: (id) => apiCall(`/api/guest-reviews/${id}`, 'DELETE', null)
};

/**
 * Image API functions (admin only)
 */
export const imageApi = {
  upload: (file, folder) => {
    const form = new FormData();
    form.append('image', file);
    form.append('folder', folder);
    return apiCall('/api/images', 'POST', form);
  },
  delete: (imageUrl) => apiCall('/api/images', 'DELETE', { imageUrl })
};

/**
 * Amenities API functions
 */
export const amenitiesApi = {
  // Get all amenities
  getAll: () => apiCall('/api/amenities', 'GET', null),
  
  // Create a new amenity
  create: (amenityData) => apiCall('/api/amenities', 'POST', amenityData),
  
  // Update an amenity by ID
  update: (id, amenityData) => apiCall(`/api/amenities/${id}`, 'PUT', amenityData),
  
  // Delete an amenity by ID
  delete: (id) => apiCall(`/api/amenities/${id}`, 'DELETE', null)
};

/**
 * Admin Metrics API functions
 */
export const adminMetricsApi = {
  // Get dashboard metrics for admin
  getMetrics: () => apiCall('/api/admin/metrics')
};