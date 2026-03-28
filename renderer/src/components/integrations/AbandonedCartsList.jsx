export default function AbandonedCartsList({ entries, onMarkRecovered }) {
    const panelStyle = {
        background: 'var(--bg2)',
        border: '1.5px solid var(--border)',
        borderRadius: 14,
        padding: 16,
        overflow: 'visible',
    };

    function statusBadgeClass(status, messageWasSent) {
        if (status === 'sent') return 'badge-sent';
        if (status === 'recovered') return messageWasSent ? 'badge-done' : 'badge-converted';
        if (status === 'abandoned') return 'badge-pending';
        if (status === 'failed') return 'badge-failed';
        if (status === 'skipped') return 'badge-gray';
        return 'badge-gray';
    }

    function getStatusLabel(status, messageWasSent) {
        if (status === 'recovered') {
            return messageWasSent ? 'recovered' : 'converted';
        }
        return status;
    }

    function messageSent(entry) {
        return entry.status === 'sent' || !!entry.sentAt || !!entry.autoRunSentAt;
    }

    return (
        <div style={panelStyle}>
            <h2 style={{ marginBottom: 10 }}>Abandoned Checkouts</h2>
            <div style={{ overflowX: 'auto' }}>
                <table className="data-table">
                    <thead>
                        <tr>
                            <th>Customer</th>
                            <th>Phone</th>
                            <th>Checkout Link</th>
                            <th>Updated</th>
                            <th>Status</th>
                            <th>Message</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {entries.length === 0 ? (
                            <tr>
                                <td colSpan="7" className="empty-state">No abandoned checkouts.</td>
                            </tr>
                        ) : entries.map((entry) => {
                            const wasMessageSent = messageSent(entry);
                            const statusLabel = getStatusLabel(entry.status, wasMessageSent);
                            return (
                            <tr key={entry.id}>
                                <td>{entry.customerName || '-'}</td>
                                <td>
                                    {entry.phone || '-'}
                                    {entry.notOnWhatsApp && (
                                        <div style={{ fontSize: 11, color: 'var(--red)', marginTop: 2, fontWeight: 500 }}>not registered on WhatsApp</div>
                                    )}
                                </td>
                                <td>
                                    {entry.checkoutLink ? (
                                        <a href={entry.checkoutLink} target="_blank" rel="noreferrer">Open</a>
                                    ) : '-'}
                                </td>
                                <td>{new Date(entry.lastEventAt || entry.createdAt || Date.now()).toLocaleString()}</td>
                                <td><span className={`badge ${statusBadgeClass(entry.status, wasMessageSent)}`}>{statusLabel}</span></td>
                                <td>
                                    <span className={`badge ${wasMessageSent ? 'badge-sent' : 'badge-gray'}`}>
                                        {wasMessageSent ? 'sent' : 'not sent'}
                                    </span>
                                </td>
                                <td>
                                    {entry.status !== 'recovered' ? (
                                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                            <button className="btn btn-ghost btn-xs" onClick={() => onMarkRecovered(entry.id)}>Mark Recovered</button>
                                        </div>
                                    ) : '—'}
                                </td>
                            </tr>
                        )})}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
