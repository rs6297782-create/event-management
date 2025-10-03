import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../config/firebase';
import { collection, addDoc, query, where, getDocs, doc, updateDoc, orderBy } from 'firebase/firestore';
import { Event, Application } from '../types';
import { Plus, Calendar, MapPin, DollarSign, Users, CheckCircle, XCircle, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export function OrganizerDashboard() {
  const { userData, logout } = useAuth();
  const navigate = useNavigate();
  const [showCreateEvent, setShowCreateEvent] = useState(false);
  const [events, setEvents] = useState<Event[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    date: '',
    venue: '',
    budget: '',
    requirements: '',
  });

  useEffect(() => {
    if (userData) {
      loadEvents();
    }
  }, [userData]);

  async function loadEvents() {
    if (!userData) return;
    const q = query(collection(db, 'events'), where('organizerId', '==', userData.uid), orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    const eventsData = snapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        date: data.date && typeof data.date === 'object' && 'seconds' in data.date ? new Date(data.date.seconds * 1000) : data.date,
        createdAt: data.createdAt && typeof data.createdAt === 'object' && 'seconds' in data.createdAt ? new Date(data.createdAt.seconds * 1000) : data.createdAt,
      } as Event;
    });
    setEvents(eventsData);
  }

  async function loadApplications(eventId: string) {
    console.log('[Organizer] Loading applications for eventId:', eventId);
    const q = query(collection(db, 'applications'), where('eventId', '==', eventId));
    const snapshot = await getDocs(q);
    console.log('[Organizer] applications query snapshot size:', snapshot.size);
    snapshot.docs.forEach((d) => console.log('[Organizer] app doc:', d.id, d.data()));

    let appsData = snapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        createdAt: data.createdAt && typeof data.createdAt === 'object' && 'seconds' in data.createdAt ? new Date(data.createdAt.seconds * 1000) : data.createdAt,
      } as Application;
    });
    console.log('[Organizer] mapped appsData:', appsData);

    if (appsData.length === 0) {
      // Fallback: show all applications for debugging
      const allSnapshot = await getDocs(collection(db, 'applications'));
      console.log('[Organizer] fallback all applications size:', allSnapshot.size);
      const allApps = allSnapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          createdAt: data.createdAt && typeof data.createdAt === 'object' && 'seconds' in data.createdAt ? new Date(data.createdAt.seconds * 1000) : data.createdAt,
        } as Application;
      });
      console.warn('[Organizer] No applications found for eventId', eventId, '. Showing all applications for debugging:', allApps);
      setApplications(allApps);
    } else {
      setApplications(appsData);
    }
  }

  async function handleCreateEvent(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    try {
      const eventData = {
        organizerId: userData!.uid,
        title: formData.title,
        description: formData.description,
        date: new Date(formData.date),
        venue: formData.venue,
        budget: parseFloat(formData.budget),
        requirements: formData.requirements.split(',').map((r) => r.trim()),
        status: 'open',
        createdAt: new Date(),
      };

      await addDoc(collection(db, 'events'), eventData);
      setShowCreateEvent(false);
      setFormData({ title: '', description: '', date: '', venue: '', budget: '', requirements: '' });
      loadEvents();
    } catch (error) {
      console.error('Error creating event:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleApplicationAction(applicationId: string, status: 'accepted' | 'rejected') {
    await updateDoc(doc(db, 'applications', applicationId), { status });
    if (selectedEvent) {
      loadApplications(selectedEvent.id);
    }
  }

  function handleEventClick(event: Event) {
    setSelectedEvent(event);
    loadApplications(event.id);
  }

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-100">
      <nav className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Organizer Dashboard</h1>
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
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-gray-800">My Events</h2>
          <button
            onClick={() => setShowCreateEvent(true)}
            className="flex items-center gap-2 bg-gradient-to-r from-orange-500 to-rose-500 text-white px-6 py-3 rounded-lg font-semibold hover:from-orange-600 hover:to-rose-600 transition"
          >
            <Plus className="w-5 h-5" />
            Create Event
          </button>
        </div>

        {showCreateEvent && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <h3 className="text-2xl font-bold text-gray-900 mb-6">Create New Event</h3>
              <form onSubmit={handleCreateEvent} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Event Title</label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                    rows={4}
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Date</label>
                    <input
                      type="date"
                      value={formData.date}
                      onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Budget ($)</label>
                    <input
                      type="number"
                      value={formData.budget}
                      onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Venue</label>
                  <input
                    type="text"
                    value={formData.venue}
                    onChange={(e) => setFormData({ ...formData, venue: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Required Services (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={formData.requirements}
                    onChange={(e) => setFormData({ ...formData, requirements: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                    placeholder="Catering, Photography, Stage Setup"
                    required
                  />
                </div>

                <div className="flex gap-4 pt-4">
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 bg-gradient-to-r from-orange-500 to-rose-500 text-white py-3 rounded-lg font-semibold hover:from-orange-600 hover:to-rose-600 transition disabled:opacity-50"
                  >
                    {loading ? 'Creating...' : 'Create Event'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCreateEvent(false)}
                    className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-lg font-semibold hover:bg-gray-300 transition"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        <div className="grid lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            {events.length === 0 ? (
              <div className="bg-white rounded-xl p-8 text-center">
                <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-600">No events yet. Create your first event!</p>
              </div>
            ) : (
              events.map((event) => (
                <div
                  key={event.id}
                  className={`bg-white rounded-xl p-6 transition hover:shadow-lg border-2 ${
                    selectedEvent?.id === event.id ? 'border-orange-500' : 'border-transparent'
                  }`}
                >
                  <h3 className="text-xl font-bold text-gray-900 mb-2">{event.title}</h3>
                  <p className="text-gray-600 mb-4 line-clamp-2">{event.description}</p>
                  <div className="flex flex-wrap gap-4 text-sm">
                    <div className="flex items-center gap-1 text-gray-700">
                      <Calendar className="w-4 h-4" />
                      {typeof event.date === 'object' && 'seconds' in event.date
                        ? new Date((event.date as any).seconds * 1000).toLocaleDateString()
                        : new Date(event.date).toLocaleDateString()}
                    </div>
                    <div className="flex items-center gap-1 text-gray-700">
                      <MapPin className="w-4 h-4" />
                      {event.venue}
                    </div>
                    <div className="flex items-center gap-1 text-gray-700">
                      <DollarSign className="w-4 h-4" />
                      ${event.budget}
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {event.requirements.map((req, idx) => (
                      <span key={idx} className="px-3 py-1 bg-orange-100 text-orange-700 rounded-full text-xs font-medium">
                        {req}
                      </span>
                    ))}
                  </div>
                  <div className="mt-4 flex justify-end">
                    <button
                      className="px-4 py-2 bg-orange-500 text-white rounded-lg font-semibold hover:bg-orange-600 transition"
                      onClick={() => handleEventClick(event)}
                    >
                      View Applications
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="bg-white rounded-xl p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Users className="w-6 h-6" />
              Applications
            </h3>

            {!selectedEvent ? (
              <div className="text-center py-12">
                <Users className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-600">Select an event to view applications</p>
              </div>
            ) : applications.length === 0 ? (
              <div className="text-center py-12">
                <Users className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-600">No applications yet for this event</p>
              </div>
            ) : (
              <div className="space-y-4">
                {applications.map((app) => (
                  <div key={app.id} className="border border-gray-200 rounded-lg p-4">
                    <div className="mb-2">
                      <h4 className="font-bold text-gray-900 text-lg">{app.applicantName}</h4>
                      <p className="text-sm text-gray-600 capitalize">{app.applicantRole}</p>
                      {app.contact && (
                        <p className="text-sm text-gray-700">Contact: <span className="font-semibold">{app.contact}</span></p>
                      )}
                    </div>
                    <p className="text-sm text-gray-700 mb-2">{app.details}</p>
                    {app.priceQuote && (
                      <p className="text-sm font-semibold text-gray-800 mb-2">Quote: ${app.priceQuote}</p>
                    )}
                    {app.availability && (
                      <p className="text-sm text-gray-600 mb-2">Availability: {app.availability}</p>
                    )}
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      app.status === 'accepted'
                        ? 'bg-green-100 text-green-700'
                        : app.status === 'rejected'
                        ? 'bg-red-100 text-red-700'
                        : 'bg-yellow-100 text-yellow-700'
                    }`}>
                      {app.status}
                    </span>
                    {app.status === 'pending' && (
                      <div className="flex gap-2 mt-3">
                        <button
                          onClick={async () => {
                            await updateDoc(doc(db, 'applications', app.id), { status: 'accepted' });
                            if (selectedEvent) loadApplications(selectedEvent.id);
                          }}
                          className="flex-1 flex items-center justify-center gap-2 bg-green-500 text-white px-4 py-2 rounded-lg font-semibold hover:bg-green-600 transition"
                        >
                          Accept
                        </button>
                        <button
                          onClick={async () => {
                            await updateDoc(doc(db, 'applications', app.id), { status: 'rejected' });
                            if (selectedEvent) loadApplications(selectedEvent.id);
                          }}
                          className="flex-1 flex items-center justify-center gap-2 bg-red-500 text-white px-4 py-2 rounded-lg font-semibold hover:bg-red-600 transition"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
