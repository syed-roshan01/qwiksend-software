import { useEffect, useState } from 'react';

export function Skeleton({ width, height, circle, style, className = '' }) {
  return (
    <div
      className={`skeleton ${className}`}
      style={{
        width: width || '100%',
        height: height || '16px',
        borderRadius: circle ? '50%' : '4px',
        ...style,
      }}
    />
  );
}

export function SkeletonText({ lines = 1, width, style }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', ...style }}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          width={Array.isArray(width) ? width[i] : width}
          height="14px"
        />
      ))}
    </div>
  );
}

export function SkeletonCard({ header, rows = 3 }) {
  return (
    <div className="card" style={{ padding: '20px' }}>
      {header && (
        <div style={{ marginBottom: '16px' }}>
          <Skeleton width="40%" height="18px" />
        </div>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {Array.from({ length: rows }).map((_, i) => (
          <Skeleton key={i} width={i === rows - 1 ? '60%' : '100%'} height="36px" />
        ))}
      </div>
    </div>
  );
}

export function SkeletonTable({ rows = 5, columns = 4 }) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            {Array.from({ length: columns }).map((_, i) => (
              <th key={i}>
                <Skeleton width={`${60 + Math.random() * 40}%`} height="12px" />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, rowIdx) => (
            <tr key={rowIdx}>
              {Array.from({ length: columns }).map((_, colIdx) => (
                <td key={colIdx}>
                  <Skeleton width={`${40 + Math.random() * 60}%`} height="14px" />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SkeletonMetric() {
  return (
    <div className="dashpro-metric" style={{ cursor: 'default' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
        <Skeleton width="60%" height="12px" />
        <Skeleton width="32px" height="32px" circle />
      </div>
      <Skeleton width="45%" height="32px" style={{ marginBottom: '8px' }} />
      <Skeleton width="70%" height="12px" />
      <Skeleton height="3px" style={{ marginTop: '12px' }} />
    </div>
  );
}

export function SkeletonStatCard() {
  return (
    <div className="dash-stat-card" style={{ cursor: 'default' }}>
      <div className="dash-stat-left">
        <Skeleton width="80px" height="11px" style={{ marginBottom: '6px' }} />
        <Skeleton width="60px" height="28px" />
      </div>
      <Skeleton width="46px" height="46px" circle />
    </div>
  );
}

// Page loading wrapper with minimum display time to prevent flash
export function PageLoader({ children, isLoading, minDuration = 400 }) {
  const [showLoader, setShowLoader] = useState(true);

  useEffect(() => {
    if (!isLoading) {
      const timer = setTimeout(() => setShowLoader(false), minDuration);
      return () => clearTimeout(timer);
    } else {
      setShowLoader(true);
    }
  }, [isLoading, minDuration]);

  if (showLoader) {
    return (
      <div className="page-loader">
        <div className="page-loader-spinner" />
      </div>
    );
  }

  return children;
}

export default Skeleton;
