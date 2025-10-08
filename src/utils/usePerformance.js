import { useEffect, useRef, useState } from "react";

// Performance monitoring hook
export const usePerformance = (componentName) => {
  const startTime = useRef(performance.now());
  const [loadTime, setLoadTime] = useState(null);

  useEffect(() => {
    const endTime = performance.now();
    const duration = endTime - startTime.current;
    setLoadTime(duration);

    // Log performance data in development
    if (process.env.NODE_ENV === "development") {
      console.log(`${componentName} loaded in ${duration.toFixed(2)}ms`);
    }
  }, [componentName]);

  return { loadTime };
};

// Lazy loading hook with error boundary
export const useLazyLoad = (importFn, fallback = null) => {
  const [Component, setComponent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadComponent = async () => {
      try {
        setLoading(true);
        const module = await importFn();
        setComponent(() => module.default || module);
        setError(null);
      } catch (err) {
        console.error("Failed to load component:", err);
        setError(err);
      } finally {
        setLoading(false);
      }
    };

    loadComponent();
  }, [importFn]);

  return { Component, loading, error, fallback };
};

// Intersection Observer hook for lazy loading images
export const useIntersectionObserver = (options = {}) => {
  const [isIntersecting, setIsIntersecting] = useState(false);
  const [hasIntersected, setHasIntersected] = useState(false);
  const elementRef = useRef(null);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasIntersected) {
          setIsIntersecting(true);
          setHasIntersected(true);
        }
      },
      {
        threshold: 0.1,
        rootMargin: "50px",
        ...options,
      }
    );

    observer.observe(element);

    return () => {
      observer.unobserve(element);
    };
  }, [hasIntersected, options]);

  return [elementRef, isIntersecting];
};

// Debounce hook for performance optimization
export const useDebounce = (value, delay) => {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
};
