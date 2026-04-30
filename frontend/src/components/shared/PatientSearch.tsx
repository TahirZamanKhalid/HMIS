import React, { useState, useRef, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, User, X } from 'lucide-react';
import { cn } from '../../lib/utils';
import api from '../../lib/api';
import type { Patient } from '../../types';

interface PatientSearchProps {
  onSelect: (patient: Patient) => void;
  selected?: Patient | null;
  onClear?: () => void;
  placeholder?: string;
  className?: string;
}

export const PatientSearch: React.FC<PatientSearchProps> = ({
  onSelect,
  selected,
  onClear,
  placeholder = 'Search patients by name, ID or phone...',
  className,
}) => {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['patient-search', query],
    queryFn: () =>
      api
        .get('/patients', { params: { search: query, limit: 8 } })
        .then((r) => r.data.data as Patient[]),
    enabled: query.length >= 2,
  });

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  if (selected) {
    return (
      <div
        className={cn(
          'flex items-center gap-3 p-3 border border-primary-300 bg-primary-50 rounded-lg',
          className
        )}
      >
        <div className="flex items-center justify-center h-9 w-9 rounded-full bg-primary-100 text-primary-700 font-semibold text-sm shrink-0">
          {selected.firstName.charAt(0)}{selected.lastName.charAt(0)}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-gray-900">
            {selected.firstName} {selected.lastName}
          </p>
          <p className="text-xs text-gray-500">
            {selected.patientId} · {selected.phone}
          </p>
        </div>
        {onClear && (
          <button
            onClick={onClear}
            className="p-1 text-gray-400 hover:text-gray-600 rounded"
            type="button"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    );
  }

  return (
    <div ref={wrapperRef} className={cn('relative', className)}>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          placeholder={placeholder}
          className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
        />
      </div>
      {isOpen && query.length >= 2 && (
        <div className="absolute z-20 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-64 overflow-y-auto">
          {isLoading && (
            <div className="px-4 py-3 text-sm text-gray-500">Searching...</div>
          )}
          {!isLoading && data && data.length === 0 && (
            <div className="px-4 py-3 text-sm text-gray-500">No patients found.</div>
          )}
          {!isLoading && data?.map((patient) => (
            <button
              key={patient.id}
              type="button"
              onClick={() => {
                onSelect(patient);
                setQuery('');
                setIsOpen(false);
              }}
              className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 text-left transition-colors"
            >
              <div className="flex items-center justify-center h-8 w-8 rounded-full bg-gray-100 text-gray-600 text-xs font-semibold shrink-0">
                {patient.firstName.charAt(0)}{patient.lastName.charAt(0)}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">
                  {patient.firstName} {patient.lastName}
                </p>
                <p className="text-xs text-gray-500">
                  {patient.patientId} · {patient.phone}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
