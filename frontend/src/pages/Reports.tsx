import { useState } from 'react';
import { reportsAPI } from '../services/api';
import type { CarEntry, Pagination as PaginationType, OutgoingSummary, EnteredSummary } from '../types';
import PaginationComponent from '../components/Pagination';
import { toast } from 'react-toastify';
import { FiSearch } from 'react-icons/fi';

/**
 * Reports Page (Admin Only)
 * Generate reports for outgoing and entered cars between date ranges.
 */

const Reports = () => {
  const [activeTab, setActiveTab] = useState<'outgoing' | 'entered'>('outgoing');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [entries, setEntries] = useState<CarEntry[]>([]);
  const [pagination, setPagination] = useState<PaginationType>({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    itemsPerPage: 10,
  });
  const [outgoingSummary, setOutgoingSummary] = useState<OutgoingSummary | null>(null);
  const [enteredSummary, setEnteredSummary] = useState<EnteredSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const fetchReport = async (page = 1) => {
    if (!startDate || !endDate) {
      toast.error('Please select both start and end dates');
      return;
    }

    setLoading(true);
    setHasSearched(true);

    try {
      if (activeTab === 'outgoing') {
        const res = await reportsAPI.getOutgoing(startDate, endDate, page, 10);
        setEntries(res.data.data || []);
        setPagination(res.data.pagination);
        setOutgoingSummary(res.data.summary);
        setEnteredSummary(null);
      } else {
        const res = await reportsAPI.getEntered(startDate, endDate, page, 10);
        setEntries(res.data.data || []);
        setPagination(res.data.pagination);
        setEnteredSummary(res.data.summary);
        setOutgoingSummary(null);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to generate report');
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (tab: 'outgoing' | 'entered') => {
    setActiveTab(tab);
    setEntries([]);
    setHasSearched(false);
    setOutgoingSummary(null);
    setEnteredSummary(null);
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleString('en-RW', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Reports</h1>
          <p className="page-subtitle">
            Generate parking reports with date range filtering
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs">
        <button
          className={`tab ${activeTab === 'outgoing' ? 'active' : ''}`}
          onClick={() => handleTabChange('outgoing')}
        >
          Outgoing Cars Report
        </button>
        <button
          className={`tab ${activeTab === 'entered' ? 'active' : ''}`}
          onClick={() => handleTabChange('entered')}
        >
          Entered Cars Report
        </button>
      </div>

      {/* Date Range Filter */}
      <div className="card filter-card">
        <div className="filter-row">
          <div className="form-group">
            <label htmlFor="report-start">Start Date & Time</label>
            <input
              id="report-start"
              type="datetime-local"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label htmlFor="report-end">End Date & Time</label>
            <input
              id="report-end"
              type="datetime-local"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
          <button className="btn btn-primary" onClick={() => fetchReport(1)}>
            <FiSearch /> Generate Report
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      {outgoingSummary && (
        <div className="report-summary">
          <div className="summary-card">
            <span className="summary-label">Total Cars Exited</span>
            <span className="summary-value">{outgoingSummary.totalCars}</span>
          </div>
          <div className="summary-card highlight">
            <span className="summary-label">Total Revenue</span>
            <span className="summary-value">
              {outgoingSummary.totalAmountCharged.toLocaleString()} RWF
            </span>
          </div>
        </div>
      )}

      {enteredSummary && (
        <div className="report-summary">
          <div className="summary-card">
            <span className="summary-label">Total Cars Entered</span>
            <span className="summary-value">{enteredSummary.totalCars}</span>
          </div>
          <div className="summary-card">
            <span className="summary-label">Still Parked</span>
            <span className="summary-value">{enteredSummary.stillParked}</span>
          </div>
          <div className="summary-card">
            <span className="summary-label">Exited</span>
            <span className="summary-value">{enteredSummary.exited}</span>
          </div>
        </div>
      )}

      {/* Results Table */}
      {hasSearched && (
        <div className="card">
          <div className="table-container">
            {loading ? (
              <div className="page-loading">
                <div className="spinner"></div>
                <p>Generating report...</p>
              </div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Plate Number</th>
                    <th>Parking</th>
                    <th>Entry Time</th>
                    <th>Exit Time</th>
                    <th>Charged (RWF)</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="empty-state">
                        No records found for the selected date range.
                      </td>
                    </tr>
                  ) : (
                    entries.map((entry) => (
                      <tr key={entry.id}>
                        <td>{entry.id}</td>
                        <td className="font-mono">{entry.plate_number}</td>
                        <td>{entry.parking_name || entry.parking_code}</td>
                        <td>{formatDate(entry.entry_date_time)}</td>
                        <td>{formatDate(entry.exit_date_time)}</td>
                        <td>
                          {parseFloat(String(entry.charged_amount)).toLocaleString()}
                        </td>
                        <td>
                          <span
                            className={`badge ${
                              entry.exit_date_time ? 'badge-green' : 'badge-orange'
                            }`}
                          >
                            {entry.exit_date_time ? 'Exited' : 'Parked'}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </div>
          <PaginationComponent
            pagination={pagination}
            onPageChange={(page) => fetchReport(page)}
          />
        </div>
      )}
    </div>
  );
};

export default Reports;
