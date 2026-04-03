import React, { useEffect, useState } from 'react';

const LiveAvatars = ({ provider, max = 5 }) => {
  const [users, setUsers] = useState([]);

  useEffect(() => {
    if (!provider) return;

    const updateUsers = () => {
      const states = provider.awareness.getStates();
      const list = Array.from(states.values())
        .map((s) => s?.user)
        .filter(Boolean);
      setUsers(list);
    };

    updateUsers();
    provider.awareness.on('change', updateUsers);
    return () => provider.awareness.off('change', updateUsers);
  }, [provider]);

  const visible = users.slice(0, max);
  const overflow = users.length - visible.length;

  return (
    <div className="flex items-center">
      <div className="flex -space-x-2 overflow-hidden">
        {visible.map((u, i) => (
          <div
            key={`${u.name}-${i}`}
            className="inline-block h-9 w-9 rounded-full ring-2 ring-white flex items-center justify-center text-[11px] font-bold text-white shadow-sm"
            style={{ backgroundColor: u.color || '#64748b' }}
            title={u.name}
          >
            {u.name?.charAt(0)?.toUpperCase()}
          </div>
        ))}
        {overflow > 0 && (
          <div
            className="inline-block h-9 w-9 rounded-full ring-2 ring-white flex items-center justify-center text-[11px] font-bold text-gray-700 bg-gray-200 shadow-sm"
            title={`${overflow} more`}
          >
            +{overflow}
          </div>
        )}
      </div>
    </div>
  );
};

export default LiveAvatars;
