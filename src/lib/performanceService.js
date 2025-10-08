// Performance optimization service
class PerformanceService {
  constructor() {
    this.cache = new Map();
    this.preloadQueue = [];
    this.isPreloading = false;
  }

  // Cache management
  setCache(key, value, ttl = 5 * 60 * 1000) {
    // 5 minutes default
    const expiry = Date.now() + ttl;
    this.cache.set(key, { value, expiry });
  }

  getCache(key) {
    const item = this.cache.get(key);
    if (!item) return null;

    if (Date.now() > item.expiry) {
      this.cache.delete(key);
      return null;
    }

    return item.value;
  }

  clearCache() {
    this.cache.clear();
  }

  // Preload critical resources
  preloadResource(url, type = "fetch") {
    if (type === "fetch") {
      return fetch(url, { method: "HEAD" });
    } else if (type === "image") {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = resolve;
        img.onerror = reject;
        img.src = url;
      });
    }
  }

  // Preload critical routes
  preloadRoute(route) {
    this.preloadQueue.push(route);
    this.processPreloadQueue();
  }

  async processPreloadQueue() {
    if (this.isPreloading || this.preloadQueue.length === 0) return;

    this.isPreloading = true;

    while (this.preloadQueue.length > 0) {
      const route = this.preloadQueue.shift();
      try {
        // Preload route component
        await import(`../pages${route}.jsx`);
      } catch (error) {
        console.warn(`Failed to preload route: ${route}`, error);
      }
    }

    this.isPreloading = false;
  }

  // Performance monitoring
  measurePerformance(name, fn) {
    const start = performance.now();
    const result = fn();
    const end = performance.now();

    if (process.env.NODE_ENV === "development") {
      console.log(`${name} took ${(end - start).toFixed(2)}ms`);
    }

    return result;
  }

  async measureAsyncPerformance(name, fn) {
    const start = performance.now();
    const result = await fn();
    const end = performance.now();

    return result;
  }

  // Resource optimization
  optimizeImage(url, options = {}) {
    const { width = 800, quality = 80, format = "webp" } = options;

    // If using a CDN or image optimization service, you can modify the URL here
    // For now, return the original URL
    return url;
  }

  // Memory management
  cleanup() {
    // Clear expired cache entries
    const now = Date.now();
    for (const [key, item] of this.cache.entries()) {
      if (now > item.expiry) {
        this.cache.delete(key);
      }
    }
  }
}

// Singleton instance
const performanceService = new PerformanceService();

// Cleanup cache periodically
setInterval(() => {
  performanceService.cleanup();
}, 60 * 1000); // Every minute

export default performanceService;
