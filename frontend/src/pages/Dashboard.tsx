import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { parkingAPI, carEntryAPI } from '../services/api';
import { FiMapPin, FiTruck, FiDollarSign, FiCheckCircle } from 'react-icons/fi';

/**
 * Dashboard Page
 * Displays overview statistics: total parkings, total spaces,
 * active cars, and today's revenue.
 */

interface Stats {
  totalParkings: number;
  totalSpaces: number;
  activeCars: number;
  todayRevenue: number;
}

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<Stats>({
    totalParkings: 0,
    totalSpaces: 0,
    activeCars: 0,
    todayRevenue: 0,
  });
  const [recentEntries, setRecentEntries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      // Fetch parkings
      const parkingsRes = await parkingAPI.getAll(1, 100);
      const parkings = parkingsRes.data.data || [];

      const totalParkings = parkingsRes.data.pagination?.totalItems || parkings.length;
      const totalSpaces = parkings.reduce(
        (sum: number, p: any) => sum + (p.available_spaces || 0),
        0
      );

      // Fetch recent car entries
      const entriesRes = await carEntryAPI.getAll(1, 10);
      const entries = entriesRes.data.data || [];

      const activeCars = entries.filter((e: any) => e.exit_date_time === null).length;

      // Approximate today's revenue from recent exited cars
      const today = new Date().toISOString().split('T')[0];
      const todayRevenue = entries
        .filter(
          (e: any) =>
            e.exit_date_time && e.exit_date_time.startsWith(today)
        )
        .reduce((sum: number, e: any) => sum + parseFloat(e.charged_amount || 0), 0);

      setStats({ totalParkings, totalSpaces, activeCars, todayRevenue });
      setRecentEntries(entries.slice(0, 5));
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('en-RW', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  };

  if (loading) {
    return (
      <div className="page-loading">
        <div className="spinner"></div>
        <p>Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div className="page dashboard-page">
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p className="page-subtitle">
            Welcome back, {user?.first_name}! Here's your parking overview.
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="stat-card stat-blue">
          <div className="stat-icon">
            <FiMapPin />
          </div>
          <div className="stat-details">
            <span className="stat-value">{stats.totalParkings}</span>
            <span className="stat-label">Total Parkings</span>
          </div>
        </div>

        <div className="stat-card stat-green">
          <div className="stat-icon">
            <FiCheckCircle />
          </div>
          <div className="stat-details">
            <span className="stat-value">{stats.totalSpaces}</span>
            <span className="stat-label">Available Spaces</span>
          </div>
        </div>

        <div className="stat-card stat-orange">
          <div className="stat-icon">
            <FiTruck />
          </div>
          <div className="stat-details">
            <span className="stat-value">{stats.activeCars}</span>
            <span className="stat-label">Cars Parked</span>
          </div>
        </div>

        <div className="stat-card stat-purple">
          <div className="stat-icon">
            <FiDollarSign />
          </div>
          <div className="stat-details">
            <span className="stat-value">
              {stats.todayRevenue.toLocaleString()} RWF
            </span>
            <span className="stat-label">Today's Revenue</span>
          </div>
        </div>
      </div>

      {/* Recent Entries Table */}
      <div className="card">
        <div className="card-header">
          <h3>Recent Car Entries</h3>
        </div>
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Plate Number</th>
                <th>Parking</th>
                <th>Entry Time</th>
                <th>Status</th>
                <th>Charged</th>
              </tr>
            </thead>
            <tbody>
              {recentEntries.length === 0 ? (
                <tr>
                  <td colSpan={5} className="empty-state">
                    No car entries yet
                  </td>
                </tr>
              ) : (
                recentEntries.map((entry) => (
                  <tr key={entry.id}>
                    <td className="font-mono">{entry.plate_number}</td>
                    <td>{entry.parking_name || entry.parking_code}</td>
                    <td>{formatDate(entry.entry_date_time)}</td>
                    <td>
                      <span
                        className={`badge ${
                          entry.exit_date_time ? 'badge-green' : 'badge-orange'
                        }`}
                      >
                        {entry.exit_date_time ? 'Exited' : 'Parked'}
                      </span>
                    </td>
                    <td>{parseFloat(entry.charged_amount).toLocaleString()} RWF</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
