import { useEffect, useState } from 'react';
import SocketService from '../services/SocketService';
import { SocketStatus } from '../types';

export const useSocket = (token?: string) => {
  const [status, setStatus] = useState<SocketStatus>(SocketService.getStatus());

  useEffect(() => {
    SocketService.start(token);
    const unsub = SocketService.onStatusChange(setStatus);
    return () => {
      unsub();
      SocketService.stop();
    };
  }, []);

  return { status };
};