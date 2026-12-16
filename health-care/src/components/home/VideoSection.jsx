'use client';

import { useState } from 'react';
import Image from 'next/image';
import { FaPlay, FaCheckCircle, FaExternalLinkAlt } from 'react-icons/fa';

export default function VideoSection() {
  // YouTube video URL - Opens in new tab since embedding is disabled by owner
  const youtubeWatchUrl = 'https://www.youtube.com/watch?v=xWaEQ_YPNy0';
  // maxresdefault (1280px) sometimes 404s — fall back to hqdefault (480px)
  const [thumbnail, setThumbnail] = useState('https://img.youtube.com/vi/xWaEQ_YPNy0/maxresdefault.jpg');

  const features = [
    'Product-specific registration details',
    'Manufacturer certificates shown where available',
    'Ask about installation and training',
    'Product-specific storage information',
    'Contact support about product questions',
    'Payment options shown at checkout or in quotations',
  ];

  const handleWatchVideo = () => {
    window.open(youtubeWatchUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <section className="home-video-section" style={{ padding: '60px 24px', background: 'linear-gradient(135deg, var(--color-brand-navy) 0%, #002B78 100%)', position: 'relative', overflow: 'hidden' }}>
      {/* Background Pattern */}
      <div style={{ position: 'absolute', inset: 0, opacity: 0.05, backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '30px 30px' }} />

      <div style={{ maxWidth: 'var(--container-width)', margin: '0 auto', position: 'relative', zIndex: 2 }}>
        <div className="home-video-grid" style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 48, alignItems: 'center' }}>
          
          {/* Left: Video Thumbnail */}
          <div style={{ position: 'relative' }}>
            <div
              onClick={handleWatchVideo}
              style={{
                position: 'relative',
                paddingBottom: '56.25%', // 16:9 aspect ratio
                borderRadius: 16,
                overflow: 'hidden',
                boxShadow: '0 20px 60px rgba(0, 0, 0, 0.4)',
                background: '#000',
                maxWidth: 640,
                cursor: 'pointer',
              }}
            >
              {/* YouTube Thumbnail */}
              <div style={{ position: 'absolute', inset: 0 }}>
                {thumbnail ? (
                  <Image
                    src={thumbnail}
                    alt="MediportBD — Leading medical equipment supplier in Bangladesh"
                    fill
                    sizes="(max-width: 1024px) 100vw, 640px"
                    style={{ objectFit: 'cover', transition: 'transform 0.3s' }}
                    onError={() => {
                      if (thumbnail.includes('maxresdefault')) {
                        setThumbnail('https://img.youtube.com/vi/xWaEQ_YPNy0/hqdefault.jpg');
                      } else {
                        setThumbnail('');
                      }
                    }}
                  />
                ) : (
                  <div style={{ position: 'absolute', inset: 0, background: '#000' }} />
                )}
                <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.3)', transition: 'background 0.3s' }} className="video-overlay" />
                
                {/* Play Button */}
                <div
                  style={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    zIndex: 10,
                    width: 80,
                    height: 80,
                    borderRadius: '50%',
                    background: 'rgba(255, 255, 255, 0.95)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.3s',
                  }}
                  className="play-button"
                >
                  <FaPlay style={{ fontSize: 'var(--text-2xl)', color: 'var(--color-brand-teal)', marginLeft: 4 }} />
                </div>
                
                {/* Watch on YouTube Badge */}
                <div style={{ 
                  position: 'absolute', 
                  bottom: 16, 
                  left: 16, 
                  background: 'rgba(255,0,0,0.9)', 
                  backdropFilter: 'blur(var(--glass-blur))', 
                  padding: '8px 16px', 
                  borderRadius: 8, 
                  fontSize: 'var(--text-xs)', 
                  color: '#fff', 
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6
                }}>
                  <FaExternalLinkAlt size={10} />
                  Watch on YouTube
                </div>

                {/* Duration Badge (if you know the video duration) */}
                <div style={{ 
                  position: 'absolute', 
                  bottom: 16, 
                  right: 16, 
                  background: 'rgba(0,0,0,0.8)', 
                  padding: '4px 8px', 
                  borderRadius: 4, 
                  fontSize: 'var(--text-xs)', 
                  color: '#fff', 
                  fontWeight: 600
                }}>
                  Click to play
                </div>
              </div>
            </div>
          </div>

          {/* Right: Content */}
          <div style={{ color: '#fff' }}>
            <h2 style={{ fontSize: 'var(--text-4xl)', fontWeight: 600, marginBottom: 12, lineHeight: 1.2 }}>
              Why Choose MediportBD?
            </h2>
            <p style={{ fontSize: 'var(--text-base)', color: 'rgba(255,255,255,0.85)', marginBottom: 24, lineHeight: 1.6 }}>
              Bangladesh&apos;s trusted partner for medical equipment, serving hospitals and diagnostic centers nationwide.
            </p>

            {/* Features Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 10, marginBottom: 24 }}>
              {features.map((feature, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '10px 14px',
                    background: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    borderRadius: 8,
                    backdropFilter: 'blur(var(--glass-blur))',
                  }}
                >
                  <FaCheckCircle style={{ fontSize: 'var(--text-base)', color: 'var(--color-brand-teal-light)', flexShrink: 0 }} />
                  <span style={{ fontSize: 'var(--text-sm)', fontWeight: 500 }}>{feature}</span>
                </div>
              ))}
            </div>

            {/* CTA Buttons */}
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                onClick={() => window.location.href = '/products'}
                style={{
                  padding: '12px 24px',
                  background: 'var(--color-brand-teal)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 8,
                  fontSize: 'var(--text-sm)',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'var(--color-brand-teal-hover)';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'var(--color-brand-teal)';
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                Browse Products
              </button>
              <button
                onClick={() => window.location.href = '/b2b'}
                style={{
                  padding: '12px 24px',
                  background: 'transparent',
                  color: '#fff',
                  border: '2px solid rgba(255, 255, 255, 0.4)',
                  borderRadius: 8,
                  fontSize: 'var(--text-sm)',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
                  e.currentTarget.style.borderColor = '#fff';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'transparent';
                  e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.4)';
                }}
              >
                B2B Solutions
              </button>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        .video-overlay {
          background: rgba(0,0,0,0.3);
        }
        div:hover .video-overlay {
          background: rgba(0,0,0,0.15);
        }
        .play-button {
          transform: translate(-50%, -50%) scale(1);
        }
        div:hover .play-button {
          transform: translate(-50%, -50%) scale(1.15);
          background: rgba(255, 255, 255, 1);
          box-shadow: 0 8px 32px rgba(24, 175, 169, 0.4);
        }
        @media (max-width: 1024px) {
          section > div > div {
            grid-template-columns: 1fr !important;
            gap: 32px !important;
          }
          h2 {
            font-size: 28px !important;
          }
          p {
            font-size: 14px !important;
          }
        }
      `}</style>
    </section>
  );
}
