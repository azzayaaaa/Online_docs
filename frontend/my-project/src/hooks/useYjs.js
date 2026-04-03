import { useEffect, useState, useRef } from 'react';
import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';
import { IndexeddbPersistence } from 'y-indexeddb';

const useYjs = ({ docId, wsUrl, user }) => {
  const [ydoc, setYdoc] = useState(null);
  const [provider, setProvider] = useState(null);
  const [status, setStatus] = useState('disconnected');
  const [connected, setConnected] = useState(false);
  const [ready, setReady] = useState(false);
  const isMounted = useRef(true);
  const providerRef = useRef(null);

  useEffect(() => {
    isMounted.current = true;
    // Reset states on docId change
    setReady(false);
    setYdoc(null);
    setProvider(null);

    if (!docId || !wsUrl) return;

    const doc = new Y.Doc();
    const userId = user?.id || 1;
    const indexeddbProvider = new IndexeddbPersistence(`doc-${docId}`, doc);

    let wsProvider = null;

    indexeddbProvider.whenSynced.then(() => {
      if (!isMounted.current) return;

      wsProvider = new WebsocketProvider(
        wsUrl,
        `document-${docId}`,
        doc,
        { connect: true, params: { userId } }
      );

      providerRef.current = wsProvider;

      wsProvider.awareness.setLocalStateField('user', {
        id: userId,
        name: user?.username || user?.name || 'Anonymous',
        color: user?.color || '#3b82f6'
      });

      const checkAndSetReady = () => {
        // МАШ ЧУХАЛ: provider болон түүний доторх doc объект БҮРЭН бэлэн эсэхийг шалгана
        if (isMounted.current && wsProvider && wsProvider.doc && doc && wsProvider.awareness) {
          setYdoc(doc);
          setProvider(wsProvider);
          
          // Tiptap-д state assign хийх хугацаа олгохын тулд бага зэрэг delay хийнэ
          setTimeout(() => {
            if (isMounted.current && wsProvider && wsProvider.awareness && wsProvider.awareness.doc) {
              setReady(true);
            }
          }, 300); 
        }
      };

      wsProvider.on('status', (event) => {
        if (isMounted.current) {
          setStatus(event.status);
          setConnected(event.status === 'connected');
          if (event.status === 'connected') {
            checkAndSetReady();
          }
        }
      });

      wsProvider.on('sync', (isSynced) => {
        if (isMounted.current && isSynced) {
          checkAndSetReady();
        }
      });
    });

    return () => {
      isMounted.current = false;
      if (wsProvider) {
        wsProvider.disconnect();
        wsProvider.destroy();
      }
      indexeddbProvider.destroy();
      doc.destroy();
      providerRef.current = null;
    };
  }, [docId, wsUrl, user?.id]);

  useEffect(() => {
    if (providerRef.current?.awareness && user) {
      providerRef.current.awareness.setLocalStateField('user', {
        id: user?.id,
        name: user?.username || user?.name || 'Anonymous',
        color: user?.color || '#3b82f6'
      });
    }
  }, [user?.username, user?.name, user?.color, user?.id]);

  const updateCursor = (position) => {
    if (provider?.awareness) {
      provider.awareness.setLocalStateField('cursor', position);
    }
  };

  return { ydoc, provider, status, connected, ready, updateCursor };
};

export default useYjs;