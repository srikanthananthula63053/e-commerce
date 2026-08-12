import { useQuery } from '@tanstack/react-query';
import * as statsApi from './statsApi';

export function useStatsSummary() {
  return useQuery({ queryKey: ['admin', 'stats'], queryFn: statsApi.getStatsSummary });
}
