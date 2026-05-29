import { useState, useEffect } from 'react';
import { parkingAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { Parking, Pagination as PaginationType } from '../types';
import PaginationComponent from '../components/Pagination';
import { toast } from 'react-toastify';
import { FiPlus, FiEdit2, FiTrash2, FiMapPin, FiX } from 'react-icons/fi';

/**
 * Parkings Page
 * List, create, edit, and delete parking locations.
 * Admin: full CRUD. Attendant: view only.
 */

const Parkings = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [parkings, setParkings] = useState<Parking[]>([]);
  const [pagination, setPagination] = useState<PaginationType>({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    itemsPerPage: 10,
  });
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingParking, setEditingParking] = useState<Parking | null>(null);
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    availableSpaces: '',
    location: '',
    feePerHour: '',
  });

  useEffect(() => {
    fetchParkings(1);
  }, []);

  const fetchParkings = async (page: number) => {
    setLoading(true);
    try {
      const res = await parkingAPI.getAll(page, 10);
      setParkings(res.data.data || []);
      if (res.data.pagination) {
        setPagination(res.data.pagination);
      }
    } catch (error: any) {
      toast.error('Failed to fetch parkings');
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = () => {
    setEditingParking(null);
    setFormData({
      code: '',
      name: '',
      availableSpaces: '',
      location: '',
      feePerHour: '',
    });
    setShowModal(true);
  };

  const openEditModal = (parking: Parking) => {
    setEditingParking(parking);
    setFormData({
      code: parking.code,
      name: parking.name,
      availableSpaces: String(parking.available_spaces),
      location: parking.location,
      feePerHour: String(parking.fee_per_hour),
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingParking) {
        await parkingAPI.update(editingParking.code, {
          name: formData.name,
          availableSpaces: parseInt(formData.availableSpaces),
          location: formData.location,
          feePerHour: parseFloat(formData.feePerHour),
        });
        toast.success('Parking updated successfully');
      } else {
        await parkingAPI.create({
          code: formData.code,
          name: formData.name,
          availableSpaces: parseInt(formData.availableSpaces),
          location: formData.location,
          feePerHour: parseFloat(formData.feePerHour),
        });
        toast.success('Parking created successfully');
      }
      setShowModal(false);
      fetchParkings(pagination.currentPage);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Operation failed');
    }
  };

  const handleDelete = async (code: string) => {
    if (!window.confirm('Are you sure you want to delete this parking?')) return;
    try {
      await parkingAPI.delete(code);
      toast.success('Parking deleted successfully');
      fetchParkings(pagination.currentPage);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Delete failed');
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Parking Locations</h1>
          <p className="page-subtitle">
            Manage all parking locations and their available spaces
          </p>
        </div>
        {isAdmin && (
          <button className="btn btn-primary" onClick={openCreateModal}>
            <FiPlus /> Add Parking
          </button>
        )}
      </div>

      {/* Parking Cards Grid */}
      {loading ? (
        <div className="page-loading">
          <div className="spinner"></div>
          <p>Loading parkings...</p>
        </div>
      ) : parkings.length === 0 ? (
        <div className="empty-state-box">
          <FiMapPin className="empty-icon" />
          <h3>No Parkings Yet</h3>
          <p>Get started by adding your first parking location.</p>
          {isAdmin && (
            <button className="btn btn-primary" onClick={openCreateModal}>
              <FiPlus /> Add Parking
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="parking-grid">
            {parkings.map((parking) => (
              <div key={parking.id} className="parking-card">
                <div className="parking-card-header">
                  <span className="parking-code">{parking.code}</span>
                  {isAdmin && (
                    <div className="parking-actions">
                      <button
                        className="icon-btn"
                        onClick={() => openEditModal(parking)}
                        title="Edit"
                      >
                        <FiEdit2 />
                      </button>
                      <button
                        className="icon-btn danger"
                        onClick={() => handleDelete(parking.code)}
                        title="Delete"
                      >
                        <FiTrash2 />
                      </button>
                    </div>
                  )}
                </div>
                <h3 className="parking-name">{parking.name}</h3>
                <p className="parking-location">
                  <FiMapPin /> {parking.location}
                </p>
                <div className="parking-stats">
                  <div className="parking-stat">
                    <span className="stat-number">{parking.available_spaces}</span>
                    <span className="stat-desc">Available Spaces</span>
                  </div>
                  <div className="parking-stat">
                    <span className="stat-number">
                      {parseFloat(String(parking.fee_per_hour)).toLocaleString()} RWF
                    </span>
                    <span className="stat-desc">Per Hour</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <PaginationComponent
            pagination={pagination}
            onPageChange={(page) => fetchParkings(page)}
          />
        </>
      )}

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingParking ? 'Edit Parking' : 'Add New Parking'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>
                <FiX />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="modal-form">
              {!editingParking && (
                <div className="form-group">
                  <label htmlFor="parking-code">Parking Code</label>
                  <input
                    id="parking-code"
                    type="text"
                    placeholder="e.g., PKG-001"
                    value={formData.code}
                    onChange={(e) =>
                      setFormData({ ...formData, code: e.target.value })
                    }
                    required
                  />
                </div>
              )}

              <div className="form-group">
                <label htmlFor="parking-name">Parking Name</label>
                <input
                  id="parking-name"
                  type="text"
                  placeholder="e.g., Kigali City Tower Parking"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="parking-spaces">Available Spaces</label>
                  <input
                    id="parking-spaces"
                    type="number"
                    min="0"
                    placeholder="50"
                    value={formData.availableSpaces}
                    onChange={(e) =>
                      setFormData({ ...formData, availableSpaces: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="parking-fee">Fee per Hour (RWF)</label>
                  <input
                    id="parking-fee"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="500"
                    value={formData.feePerHour}
                    onChange={(e) =>
                      setFormData({ ...formData, feePerHour: e.target.value })
                    }
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="parking-location">Location</label>
                <input
                  id="parking-location"
                  type="text"
                  placeholder="e.g., KG 7 Ave, Kigali"
                  value={formData.location}
                  onChange={(e) =>
                    setFormData({ ...formData, location: e.target.value })
                  }
                  required
                />
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingParking ? 'Update Parking' : 'Create Parking'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Parkings;
