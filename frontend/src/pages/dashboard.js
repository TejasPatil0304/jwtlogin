import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import useAxios from '../pages/hooks/useAxios';

export default function Dashboard() {
  const router = useRouter();
  const [dashboardData, setDashboardData] = useState(null);
  const [bannersData, setBannersData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bannersLoading, setBannersLoading] = useState(true);
  const [timeRemaining, setTimeRemaining] = useState(180);
  const axios = useAxios();

  // Fetch user dashboard data
  const fetchDashboard = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/dashboard', {
        withCredentials: true
      });
      setDashboardData(res.data);
      
      if (res.data.timeRemaining) {
        setTimeRemaining(Math.floor(res.data.timeRemaining / 1000));
      }
    } catch (err) {
      console.error('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch banners from external API through our backend
  const fetchBanners = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/banners', {
        withCredentials: true
      });
      setBannersData(res.data.data);
    } catch (err) {
      console.error('Banners fetch error:', err);
    } finally {
      setBannersLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await axios.post('http://localhost:5000/api/auth/logout', {}, { 
        withCredentials: true 
      });
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('loginTime');
      router.push('/');
    }
  };

  const handleBannerClick = (banner) => {
    console.log('Banner clicked:', banner.title);
    alert(`Opening: ${banner.title}`);
  };

  // Calculate time since login
  useEffect(() => {
    const loginTime = localStorage.getItem('loginTime');
    if (!loginTime) {
      router.push('/');
      return;
    }

    const updateTimeRemaining = () => {
      const currentTime = Date.now();
      const timeSinceLogin = currentTime - parseInt(loginTime);
      const remaining = Math.max(0, 180000 - timeSinceLogin);
      
      setTimeRemaining(Math.floor(remaining / 1000));
      
      if (remaining <= 0) {
        console.log('⏰ 3 minutes completed since login - redirecting');
        localStorage.removeItem('accessToken');
        localStorage.removeItem('loginTime');
        window.location.href = '/';
      }
    };

    updateTimeRemaining();
    const timer = setInterval(updateTimeRemaining, 1000);

    return () => clearInterval(timer);
  }, [router]);

  // Initial data fetch
  useEffect(() => {
    fetchDashboard();
    fetchBanners();
  }, []);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const getProgressColor = () => {
    if (timeRemaining > 120) return '#28a745';
    if (timeRemaining > 60) return '#ffc107';
    if (timeRemaining > 30) return '#fd7e14';
    return '#dc3545';
  };

  if (loading) {
    return (
      <div style={{ maxWidth: 1200, margin: '50px auto', textAlign: 'center' }}>
        <h1>डॅशबोर्ड</h1>
        <p>तुमचा डेटा लोड होत आहे...</p>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      
      {/* Header Section */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        marginBottom: '30px',
        paddingBottom: '20px',
        borderBottom: '2px solid #f0f0f0'
      }}>
        <div>
          <h1 style={{ margin: 0, color: '#2c5530', fontSize: '32px' }}>🌿 कृषी व्यवस्थापन</h1>
          <p style={{ margin: '5px 0 0 0', color: '#666' }}>
            {dashboardData?.message || 'स्वागत आहे!'}
          </p>
        </div>
        
        {/* Session Timer */}
        <div style={{ 
          backgroundColor: '#f8f9fa', 
          padding: '15px 20px', 
          borderRadius: '12px',
          border: `2px solid ${getProgressColor()}`,
          textAlign: 'center',
          minWidth: '120px'
        }}>
          <div style={{ fontSize: '12px', color: '#666', marginBottom: '5px' }}>शेष वेळ</div>
          <div style={{ fontSize: '20px', fontWeight: 'bold', color: getProgressColor() }}>
            {formatTime(timeRemaining)}
          </div>
        </div>
      </div>

      {/* Banners Section */}
      <div style={{ marginBottom: '40px' }}>
        <h2 style={{ color: '#2c5530', marginBottom: '20px' }}>🎯 सध्याचे ऑफर्स</h2>
        
        {bannersLoading ? (
          <p>ऑफर्स लोड होत आहेत...</p>
        ) : bannersData && bannersData.banners ? (
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', 
            gap: '20px' 
          }}>
            {bannersData.banners.map((banner) => (
              <div
                key={banner._id}
                onClick={() => handleBannerClick(banner)}
                style={{
                  background: `linear-gradient(135deg, ${banner.gradientColors[0]}, ${banner.gradientColors[1]})`,
                  padding: '25px',
                  borderRadius: '15px',
                  color: 'white',
                  cursor: 'pointer',
                  boxShadow: '0 4px 15px rgba(0,0,0,0.2)',
                  transition: 'transform 0.3s ease, box-shadow 0.3s ease',
                  position: 'relative',
                  overflow: 'hidden'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-5px)';
                  e.currentTarget.style.boxShadow = '0 8px 25px rgba(0,0,0,0.3)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 4px 15px rgba(0,0,0,0.2)';
                }}
              >
                {/* Badge */}
                <div style={{
                  position: 'absolute',
                  top: '15px',
                  right: '15px',
                  backgroundColor: 'rgba(255,255,255,0.2)',
                  padding: '5px 10px',
                  borderRadius: '20px',
                  fontSize: '12px',
                  fontWeight: 'bold',
                  backdropFilter: 'blur(10px)'
                }}>
                  {banner.badge}
                </div>

                {/* Emoji */}
                <div style={{ fontSize: '40px', marginBottom: '10px' }}>
                  {banner.emoji}
                </div>

                {/* Content */}
                <h3 style={{ 
                  margin: '0 0 10px 0', 
                  fontSize: '20px', 
                  fontWeight: 'bold' 
                }}>
                  {banner.title}
                </h3>
                <p style={{ 
                  margin: '0 0 20px 0', 
                  fontSize: '14px',
                  opacity: '0.9'
                }}>
                  {banner.subtitle}
                </p>

                {/* Button */}
                <button
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.2)',
                    border: '1px solid rgba(255,255,255,0.3)',
                    color: 'white',
                    padding: '8px 16px',
                    borderRadius: '20px',
                    cursor: 'pointer',
                    fontSize: '14px',
                    fontWeight: 'bold',
                    backdropFilter: 'blur(10px)',
                    transition: 'all 0.3s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.target.style.backgroundColor = 'rgba(255,255,255,0.3)';
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.backgroundColor = 'rgba(255,255,255,0.2)';
                  }}
                >
                  {banner.buttonText}
                </button>

                {/* Stats */}
                <div style={{
                  position: 'absolute',
                  bottom: '10px',
                  left: '15px',
                  fontSize: '10px',
                  opacity: '0.7',
                  display: 'flex',
                  gap: '10px'
                }}>
                  <span>👁️ {banner.views}</span>
                  <span>👆 {banner.clicks}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p>ऑफर्स उपलब्ध नाहीत</p>
        )}
      </div>

      {/* User Info Section - FIXED with Optional Chaining */}
      {dashboardData && dashboardData.user && (
        <div style={{ 
          backgroundColor: '#f8f9fa', 
          padding: '25px', 
          borderRadius: '12px',
          marginBottom: '30px'
        }}>
          <h3 style={{ color: '#2c5530', marginBottom: '15px' }}>👤 तुमची माहिती</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px' }}>
            <div>
              <strong>ईमेल:</strong> {dashboardData.user.email || 'N/A'}
            </div>
            <div>
              <strong>सदस्य since:</strong> {dashboardData.user.joined ? new Date(dashboardData.user.joined).toLocaleDateString() : 'N/A'}
            </div>
            <div>
              <strong>अंतिम लॉगिन:</strong> {new Date().toLocaleString()}
            </div>
          </div>
        </div>
      )}

      {/* Debug Info - Remove this in production */}
      <div style={{ 
        backgroundColor: '#fff3cd', 
        padding: '15px', 
        borderRadius: '8px',
        marginBottom: '20px',
        border: '1px solid #ffeaa7'
      }}>
        <h4 style={{ margin: '0 0 10px 0', color: '#856404' }}>Debug Info:</h4>
        <pre style={{ fontSize: '12px', color: '#856404' }}>
          Dashboard Data: {JSON.stringify(dashboardData, null, 2)}
        </pre>
      </div>

      {/* Actions */}
      <div style={{ 
        display: 'flex', 
        gap: '15px', 
        justifyContent: 'center',
        marginTop: '30px'
      }}>
        <button
          onClick={fetchBanners}
          disabled={bannersLoading}
          style={{
            padding: '12px 24px',
            backgroundColor: '#28a745',
            color: '#fff',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
            fontSize: '16px',
            opacity: bannersLoading ? 0.6 : 1
          }}
        >
          {bannersLoading ? 'लोड होत आहे...' : '🔄 ऑफर्स रिफ्रेश करा'}
        </button>
        
        <button
          onClick={() => {
            fetchDashboard();
            fetchBanners();
          }}
          style={{
            padding: '12px 24px',
            backgroundColor: '#0070f3',
            color: '#fff',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
            fontSize: '16px'
          }}
        >
          🔄 सर्व डेटा रिफ्रेश करा
        </button>
        
        <button
          onClick={handleLogout}
          style={{
            padding: '12px 24px',
            backgroundColor: '#dc3545',
            color: '#fff',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
            fontSize: '16px'
          }}
        >
          🚪 लॉगआउट
        </button>
      </div>
    </div>
  );
}