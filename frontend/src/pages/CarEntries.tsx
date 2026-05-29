import { useState, useEffect } from 'react';
import { carEntryAPI, parkingAPI } from '../services/api';
import type { CarEntry, Parking, Pagination as PaginationType, Ticket, Bill } from '../types';
import PaginationComponent from '../components/Pagination';
import { toast } from 'react-toastify';
import {
  FiPlus,
  FiLogOut as FiExit,
  FiFileText,
  FiX,
  FiPrinter,
  FiDownload,
} from 'react-icons/fi';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

/**
 * Car Entries Page
 * Register car entries, process exits, view tickets and bills.
 */

const CarEntries = () => {
  const [entries, setEntries] = useState<CarEntry[]>([]);
  const [parkings, setParkings] = useState<Parking[]>([]);
  const [pagination, setPagination] = useState<PaginationType>({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    itemsPerPage: 10,
  });
  const [loading, setLoading] = useState(true);
  const [showEntryModal, setShowEntryModal] = useState(false);
  const [showTicketModal, setShowTicketModal] = useState(false);
  const [showBillModal, setShowBillModal] = useState(false);
  const [currentTicket, setCurrentTicket] = useState<Ticket | null>(null);
  const [currentBill, setCurrentBill] = useState<Bill | null>(null);
  const [formData, setFormData] = useState({
    plateNumber: '',
    parkingCode: '',
  });

  useEffect(() => {
    fetchEntries(1);
    fetchParkings();
  }, []);

  const fetchEntries = async (page: number) => {
    setLoading(true);
    try {
      const res = await carEntryAPI.getAll(page, 10);
      setEntries(res.data.data || []);
      if (res.data.pagination) setPagination(res.data.pagination);
    } catch (error) {
      toast.error('Failed to fetch car entries');
    } finally {
      setLoading(false);
    }
  };

  const fetchParkings = async () => {
    try {
      const res = await parkingAPI.getAll(1, 100);
      setParkings(res.data.data || []);
    } catch (error) {
      console.error('Failed to fetch parkings for dropdown');
    }
  };

  const handleRegisterEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await carEntryAPI.register(formData);
      toast.success('Car entry registered successfully!');
      setShowEntryModal(false);
      setFormData({ plateNumber: '', parkingCode: '' });
      fetchEntries(pagination.currentPage);

      // Show ticket automatically
      const entryId = res.data.data.id;
      handleViewTicket(entryId);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to register entry');
    }
  };

  const handleProcessExit = async (id: number) => {
    if (!window.confirm('Process exit for this car? The bill will be calculated.'))
      return;
    try {
      await carEntryAPI.processExit(id);
      toast.success('Car exit processed successfully!');
      fetchEntries(pagination.currentPage);
      handleViewBill(id);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to process exit');
    }
  };

  const handleViewTicket = async (id: number) => {
    try {
      const res = await carEntryAPI.getTicket(id);
      setCurrentTicket(res.data.data);
      setShowTicketModal(true);
    } catch (error: any) {
      toast.error('Failed to load ticket');
    }
  };

  const handleViewBill = async (id: number) => {
    try {
      const res = await carEntryAPI.getBill(id);
      setCurrentBill(res.data.data);
      setShowBillModal(true);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to load bill');
    }
  };

  const downloadPDF = async (elementId: string, filename: string) => {
    const element = document.getElementById(elementId);
    if (!element) return;

    try {
      const canvas = await html2canvas(element, { scale: 2, backgroundColor: '#1a1f36' });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'px',
        format: [canvas.width / 2, canvas.height / 2],
      });
      pdf.addImage(imgData, 'PNG', 0, 0, canvas.width / 2, canvas.height / 2);
      pdf.save(`${filename}.pdf`);
    } catch (error) {
      toast.error('Failed to generate PDF');
    }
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
          <h1>Car Entries</h1>
          <p className="page-subtitle">
            Manage car entries, process exits, and generate tickets/bills
          </p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => setShowEntryModal(true)}
        >
          <FiPlus /> Register Entry
        </button>
      </div>

      {/* Entries Table */}
      <div className="card">
        <div className="table-container">
          {loading ? (
            <div className="page-loading">
              <div className="spinner"></div>
              <p>Loading entries...</p>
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
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {entries.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="empty-state">
                      No car entries yet. Register the first car entry.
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
                      <td>
                        <div className="action-buttons">
                          <button
                            className="icon-btn"
                            onClick={() => handleViewTicket(entry.id)}
                            title="View Ticket"
                          >
                            <FiFileText />
                          </button>
                          {!entry.exit_date_time && (
                            <button
                              className="icon-btn warning"
                              onClick={() => handleProcessExit(entry.id)}
                              title="Process Exit"
                            >
                              <FiExit />
                            </button>
                          )}
                          {entry.exit_date_time && (
                            <button
                              className="icon-btn success"
                              onClick={() => handleViewBill(entry.id)}
                              title="View Bill"
                            >
                              <FiPrinter />
                            </button>
                          )}
                        </div>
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
          onPageChange={(page) => fetchEntries(page)}
        />
      </div>

      {/* Register Entry Modal */}
      {showEntryModal && (
        <div className="modal-overlay" onClick={() => setShowEntryModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Register Car Entry</h3>
              <button
                className="modal-close"
                onClick={() => setShowEntryModal(false)}
              >
                <FiX />
              </button>
            </div>
            <form onSubmit={handleRegisterEntry} className="modal-form">
              <div className="form-group">
                <label htmlFor="entry-plate">Plate Number</label>
                <input
                  id="entry-plate"
                  type="text"
                  placeholder="e.g., RAD 123 A"
                  value={formData.plateNumber}
                  onChange={(e) =>
                    setFormData({ ...formData, plateNumber: e.target.value.toUpperCase() })
                  }
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="entry-parking">Parking Location</label>
                <select
                  id="entry-parking"
                  value={formData.parkingCode}
                  onChange={(e) =>
                    setFormData({ ...formData, parkingCode: e.target.value })
                  }
                  required
                >
                  <option value="">Select a parking</option>
                  {parkings
                    .filter((p) => p.available_spaces > 0)
                    .map((p) => (
                      <option key={p.code} value={p.code}>
                        {p.name} ({p.available_spaces} spaces) — {p.fee_per_hour}
                        RWF/hr
                      </option>
                    ))}
                </select>
              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowEntryModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Register Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Ticket Modal */}
      {showTicketModal && currentTicket && (
        <div className="modal-overlay" onClick={() => setShowTicketModal(false)}>
          <div className="modal ticket-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>🎫 Parking Ticket</h3>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => downloadPDF('ticket-content-pdf', `Ticket_${currentTicket.ticketNumber}`)}
                >
                  <FiDownload /> Download PDF
                </button>
                <button
                  className="modal-close"
                  onClick={() => setShowTicketModal(false)}
                >
                  <FiX />
                </button>
              </div>
            </div>
            <div id="ticket-content-pdf" className="ticket-content" style={{ padding: '20px' }}>
              <div className="ticket-header-section">
                <h2>XWZ PARKING</h2>
                <p className="ticket-number">{currentTicket.ticketNumber}</p>
              </div>
              <div className="ticket-details">
                <div className="ticket-row">
                  <span>Plate Number</span>
                  <strong>{currentTicket.plateNumber}</strong>
                </div>
                <div className="ticket-row">
                  <span>Parking</span>
                  <strong>{currentTicket.parkingName}</strong>
                </div>
                <div className="ticket-row">
                  <span>Location</span>
                  <strong>{currentTicket.parkingLocation}</strong>
                </div>
                <div className="ticket-row">
                  <span>Entry Time</span>
                  <strong>{formatDate(currentTicket.entryDateTime)}</strong>
                </div>
                <div className="ticket-row">
                  <span>Fee/Hour</span>
                  <strong>{currentTicket.feePerHour} RWF</strong>
                </div>
              </div>
              <p className="ticket-message">{currentTicket.message}</p>
            </div>
          </div>
        </div>
      )}

      {/* Bill Modal */}
      {showBillModal && currentBill && (
        <div className="modal-overlay" onClick={() => setShowBillModal(false)}>
          <div className="modal bill-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>🧾 Parking Bill</h3>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => downloadPDF('bill-content-pdf', `Bill_${currentBill.billNumber}`)}
                >
                  <FiDownload /> Download PDF
                </button>
                <button
                  className="modal-close"
                  onClick={() => setShowBillModal(false)}
                >
                  <FiX />
                </button>
              </div>
            </div>
            <div id="bill-content-pdf" className="bill-content" style={{ padding: '20px' }}>
              <div className="ticket-header-section">
                <h2>XWZ PARKING</h2>
                <p className="ticket-number">{currentBill.billNumber}</p>
              </div>
              <div className="ticket-details">
                <div className="ticket-row">
                  <span>Plate Number</span>
                  <strong>{currentBill.plateNumber}</strong>
                </div>
                <div className="ticket-row">
                  <span>Parking</span>
                  <strong>{currentBill.parkingName}</strong>
                </div>
                <div className="ticket-row">
                  <span>Entry Time</span>
                  <strong>{formatDate(currentBill.entryDateTime)}</strong>
                </div>
                <div className="ticket-row">
                  <span>Exit Time</span>
                  <strong>{formatDate(currentBill.exitDateTime)}</strong>
                </div>
                <div className="ticket-row">
                  <span>Duration</span>
                  <strong>
                    {Math.floor(currentBill.durationMinutes / 60)}h {currentBill.durationMinutes % 60}m
                  </strong>
                </div>
                <div className="ticket-row">
                  <span>Rate</span>
                  <strong>{currentBill.feePerHour} RWF/hr</strong>
                </div>
                <div className="ticket-row total">
                  <span>Total Charged</span>
                  <strong>{currentBill.totalCharged.toLocaleString()} RWF</strong>
                </div>
              </div>
              <p className="ticket-message">{currentBill.message}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CarEntries;
