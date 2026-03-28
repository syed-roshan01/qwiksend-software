import { useState, useEffect } from 'react';

function CountdownTimer({ entry, delayMinutes = 10 }) {
    const [remaining, setRemaining] = useState('');

    useEffect(() => {
        const updateTimer = () => {
            const targetMs = entry.nextSendAt
                ? new Date(entry.nextSendAt).getTime()
                : new Date(entry.lastEventAt || entry.createdAt).getTime() + delayMinutes * 60 * 1000;
            const remainingMs = Math.max(0, targetMs - Date.now());

            if (remainingMs === 0) {
                setRemaining('Moving...');
            } else {
                const secs = Math.ceil(remainingMs / 1000);
                const mins = Math.floor(secs / 60);
                const secsRem = secs % 60;
                setRemaining(`${mins}:${String(secsRem).padStart(2, '0')}`);
            }
        };

        updateTimer();
        const interval = setInterval(updateTimer, 1000);
        return () => clearInterval(interval);
    }, [entry, delayMinutes]);

    return <span style={{ fontWeight: 500, color: remaining === 'Moving...' ? 'var(--orange)' : 'var(--txt1)' }}>{remaining}</span>;
}

export default function RecentCartEvents({ entries, onMarkRecovered, onMoveToAbandoned, delayMinutes = 10 }) {
    const panelStyle = {
        background: 'var(--bg2)',
        border: '1.5px solid var(--border)',
        borderRadius: 14,
        padding: 16,
        overflow: 'visible',
    };

    return (
        <div style={panelStyle}>
            <h2 style={{ marginBottom: 10 }}>Checkout Events</h2>
            <p style={{ marginBottom: 16, fontSize: 12, color: 'var(--txt3)' }}>
                Entries automatically move to Abandoned Checkouts after the configured delay with no new webhook updates.
            </p>
            <div style={{ overflowX: 'auto' }}>
                <table className="data-table">
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Phone</th>
                            <th>Checkout Link</th>
                            <th>Auto-Move In</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {entries.length === 0 ? (
                            <tr>
                                <td colSpan="5" className="empty-state">No checkout events.</td>
                            </tr>
                        ) : entries.map((entry) => (
                            <tr key={entry.id}>
                                <td>{entry.customerName || '-'}</td>
                                <td>{entry.phone || '-'}</td>
                                <td>
                                    {entry.checkoutLink ? (
                                        <a href={entry.checkoutLink} target="_blank" rel="noreferrer" style={{ fontSize: 12 }}>Open</a>
                                    ) : '-'}
                                </td>
                                <td>
                                    <CountdownTimer entry={entry} delayMinutes={delayMinutes} />
                                </td>
                                <td>
                                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                        <button className="btn btn-ghost btn-xs" onClick={() => onMoveToAbandoned(entry.id)}>
                                            Abandoned
                                        </button>
                                        <button className="btn btn-ghost btn-xs" onClick={() => onMarkRecovered(entry.id)}>
                                            Recovered
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
