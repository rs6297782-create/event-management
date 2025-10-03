import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../config/firebase';
import { collection, query, getDocs, addDoc, where, orderBy } from 'firebase/firestore';
import { Event, Application } from '../types';
import { Calendar, MapPin, DollarSign, Filter, Send, Briefcase, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export function VendorPhotographerDashboard() {
  const { userData, logout } = useAuth();
  const navigate = useNavigate();
  const [events, setEvents] = useState<Event[]>([]);
  const [myApplications, setMyApplications] = useState<Application[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [showApplicationForm, setShowApplicationForm] = useState(false);
  const [filterDate, setFilterDate] = useState('');
  const [loading, setLoading] = useState(false);

  const [applicationData, setApplicationData] = useState({
    details: '',
    priceQuote: '',
    availability: '',
  });

  useEffect(() => {
    loadEvents();
    loadMyApplications();
  }, []);

  async function loadEvents() {
    const q = query(collection(db, 'events'), where('status', '==', 'open'), orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    const eventsData = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Event));
    setEvents(eventsData);
  }

  async function loadMyApplications() {
    if (!userData) return;
    const q = query(collection(db, 'applications'), where('applicantId', '==', userData.uid));
    const snapshot = await getDocs(q);
    const appsData = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Application));
    setMyApplications(appsData);
  }

  async function handleApply(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedEvent || !userData) return;
    setLoading(true);

    try {
      const application = {
        eventId: selectedEvent.id,
        applicantId: userData.uid,
        applicantName: userData.name,
        applicantRole: userData.role,
        details: applicationData.details,
        priceQuote: parseFloat(applicationData.priceQuote),
        availability: applicationData.availability,
        status: 'pending',
        createdAt: new Date(),
      };

      await addDoc(collection(db, 'applications'), application);
      setShowApplicationForm(false);
      setSelectedEvent(null);
      setApplicationData({ details: '', priceQuote: '', availability: '' });
      loadMyApplications();
    } catch (error) {
      console.error('Error submitting application:', error);
    } finally {
      setLoading(false);
    }
  }

  const filteredEvents = filterDate
    ? events.filter((event) => {
        const eventDate = new Date(event.date.seconds * 1000).toISOString().split('T')[0];
        return eventDate === filterDate;
      })
    : events;

  const hasApplied = (eventId: string) => {
    return myApplications.some((app) => app.eventId === eventId);
  };

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-100">
      <nav className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 capitalize">{userData?.role} Dashboard</h1>
              <p className="text-sm text-gray-600">Welcome back, {userData?.name}</p>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:text-orange-600 transition"
            >
              <LogOut className="w-5 h-5" />
              Logout
            </button>
          </div>

          <div className="flex gap-4 mt-4">
            <button
              onClick={() => setFilterDate('')}
              className={`px-4 py-2 rounded-lg font-semibold transition ${
                !filterDate
                  ? 'bg-orange-500 text-white'
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              All Events
            </button>
            <button
              onClick={() => setFilterDate('')}
              className={`px-4 py-2 rounded-lg font-semibold transition ${
                filterDate
                  ? 'bg-orange-500 text-white'
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              My Applications
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-gray-800">Available Events</h2>
          <div className="flex items-center gap-2">
            <Filter className="w-5 h-5 text-gray-600" />
            <input
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {filteredEvents.map((event) => {
            const applied = hasApplied(event.id);
            return (
              <div key={event.id} className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition">
                <h3 className="text-xl font-bold text-gray-900 mb-2">{event.title}</h3>
                <p className="text-gray-600 mb-4 line-clamp-2">{event.description}</p>

                <div className="space-y-2 mb-4">
                  <div className="flex items-center gap-2 text-sm text-gray-700">
                    <Calendar className="w-4 h-4" />
                    {new Date(event.date.seconds * 1000).toLocaleDateString()}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-700">
                    <MapPin className="w-4 h-4" />
                    {event.venue}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-700">
                    <DollarSign className="w-4 h-4" />
                    Budget: ${event.budget}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 mb-4">
                  {event.requirements.map((req, idx) => (
                    <span key={idx} className="px-3 py-1 bg-orange-100 text-orange-700 rounded-full text-xs font-medium">
                      {req}
                    </span>
                  ))}
                </div>

                {applied ? (
                  <div className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg text-center font-semibold">
                    Already Applied
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      setSelectedEvent(event);
                      setShowApplicationForm(true);
                    }}
                    className="w-full bg-gradient-to-r from-orange-500 to-rose-500 text-white px-4 py-2 rounded-lg font-semibold hover:from-orange-600 hover:to-rose-600 transition flex items-center justify-center gap-2"
                  >
                    <Send className="w-4 h-4" />
                    Apply Now
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <div className="bg-white rounded-xl p-6">
          <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Briefcase className="w-6 h-6" />
            My Applications
          </h3>

          {myApplications.length === 0 ? (
            <div className="text-center py-12">
              <Briefcase className="w-12 h-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-600">No applications yet. Start applying to events!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {myApplications.map((app) => (
                <div key={app.id} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h4 className="font-bold text-gray-900">Application Details</h4>
                      <p className="text-sm text-gray-600">Event ID: {app.eventId}</p>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        app.status === 'accepted'
                          ? 'bg-green-100 text-green-700'
                          : app.status === 'rejected'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-yellow-100 text-yellow-700'
                      }`}
                    >
                      {app.status}
                    </span>
                  </div>

                  <p className="text-sm text-gray-700 mb-2">{app.details}</p>
                  {app.priceQuote && <p className="text-sm font-semibold text-gray-800">Quote: ${app.priceQuote}</p>}
                  {app.availability && <p className="text-sm text-gray-600">Availability: {app.availability}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showApplicationForm && selectedEvent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-8 max-w-lg w-full">
            <h3 className="text-2xl font-bold text-gray-900 mb-2">Apply to Event</h3>
            <p className="text-gray-600 mb-6">{selectedEvent.title}</p>

            <form onSubmit={handleApply} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Service Details</label>
                <textarea
                  value={applicationData.details}
                  onChange={(e) => setApplicationData({ ...applicationData, details: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  rows={4}
                  placeholder="Describe your services and what you can offer..."
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Price Quote ($)</label>
                <input
                  type="number"
                  value={applicationData.priceQuote}
                  onChange={(e) => setApplicationData({ ...applicationData, priceQuote: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Availability</label>
                <input
                  type="text"
                  value={applicationData.availability}
                  onChange={(e) => setApplicationData({ ...applicationData, availability: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  placeholder="Full day, Morning only, etc."
                  required
                />
              </div>

              <div className="flex gap-4 pt-4">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-gradient-to-r from-orange-500 to-rose-500 text-white py-3 rounded-lg font-semibold hover:from-orange-600 hover:to-rose-600 transition disabled:opacity-50"
                >
                  {loading ? 'Submitting...' : 'Submit Application'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowApplicationForm(false);
                    setSelectedEvent(null);
                  }}
                  className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-lg font-semibold hover:bg-gray-300 transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
