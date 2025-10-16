import { useEffect } from 'react';
import axios from 'axios';
import { useRouter } from 'next/router';

const useAxios = () => {
  const router = useRouter();

  useEffect(() => {
    // Request interceptor to add auth token
    const requestInterceptor = axios.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('accessToken');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor to handle token refresh
    const responseInterceptor = axios.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config;

        // Access token expired (403) - try to refresh
        if (error.response?.status === 403 && !originalRequest._retry) {
          originalRequest._retry = true;

          try {
            console.log('🔄 Access token expired, attempting refresh...');
            const response = await axios.post(
              'http://localhost:5000/api/auth/refresh', 
              {}, 
              { withCredentials: true }
            );
            
            const { accessToken } = response.data;
            localStorage.setItem('accessToken', accessToken);
            console.log('✅ New access token received');
            
            // Retry original request with new token
            originalRequest.headers.Authorization = `Bearer ${accessToken}`;
            return axios(originalRequest);
          } catch (refreshError) {
            // Refresh token expired - redirect to login
            console.log('🔴 Refresh token expired - redirecting to login');
            localStorage.removeItem('accessToken');
            
            // Force redirect only if we're not already on login page
            if (window.location.pathname !== '/') {
              window.location.href = '/'; // Hard redirect for page refresh
            }
            return Promise.reject(refreshError);
          }
        }

        // Unauthorized (401) - redirect to login
        if (error.response?.status === 401) {
          console.log('🔴 Unauthorized - redirecting to login');
          localStorage.removeItem('accessToken');
          
          if (window.location.pathname !== '/') {
            window.location.href = '/'; // Hard redirect for page refresh
          }
        }

        return Promise.reject(error);
      }
    );

    return () => {
      axios.interceptors.request.eject(requestInterceptor);
      axios.interceptors.response.eject(responseInterceptor);
    };
  }, [router]);

  return axios;
};

export default useAxios;