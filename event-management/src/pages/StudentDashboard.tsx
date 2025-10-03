import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../config/firebase';
import { collection, query, getDocs, addDoc, where, orderBy } from 'firebase/firestore';
import { Event, Application } from '../types';
import { Calendar, MapPin, Users, Send, Briefcase, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export function StudentDashboard() {
  const { userData, logout } = useAuth();
  const navigate = useNavigate();
  const [events, setEvents] = useState<Event[]>([]);
  const [myGigs, setMyGigs] = useState<Application[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [showApplicationForm, setShowApplicationForm] = useState(false);
  const [loading, setLoading] = useState(false);

  const [applicationData, setApplicationData] = useState({
    details: '',
    availability: '',
  });

  useEffect(() => {
    loadEvents();
    loadMyGigs();
  }, []);

  async function loadEvents() {
    const q = query(collection(db, 'events'), where('status', '==', 'open'), orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    const eventsData = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Event));
    setEvents(eventsData);
  }

  async function loadMyGigs() {
    if (!userData) return;
    const q = query(collection(db, 'applications'), where('applicantId', '==', userData.uid));
    const snapshot = await getDocs(q);
    const gigsData = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Application));
    setMyGigs(gigsData);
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
        availability: applicationData.availability,
        status: 'pending',
        createdAt: new Date(),
      };

      await addDoc(collection(db, 'applications'), application);
      setShowApplicationForm(false);
      setSelectedEvent(null);
      setApplicationData({ details: '', availability: '' });
      loadMyGigs();
    } catch (error) {
      console.error('Error submitting application:', error);
    } finally {
      setLoading(false);
    }
  }

  const hasApplied = (eventId: string) => {
    return myGigs.some((gig) => gig.eventId === eventId);
  };

  const acceptedGigs = myGigs.filter((gig) => gig.status === 'accepted');

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-100">
      <nav className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Student Worker Dashboard</h1>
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
        <div className="mb-8">
          <h2 className="text-xl font-bold text-gray-800 mb-6">Available Gigs</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map((event) => {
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
        </div>

        <div className="bg-white rounded-xl p-6 mb-8">
          <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Briefcase className="w-6 h-6 text-green-600" />
            My Gigs (Accepted)
          </h3>

          {acceptedGigs.length === 0 ? (
            <div className="text-center py-12">
              <Briefcase className="w-12 h-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-600">No accepted gigs yet. Keep applying!</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {acceptedGigs.map((gig) => (
                <div key={gig.id} className="border-2 border-green-200 rounded-lg p-4 bg-green-50">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h4 className="font-bold text-gray-900">Event Gig</h4>
                      <p className="text-sm text-gray-600">Event ID: {gig.eventId}</p>
                    </div>
                    <span className="px-3 py-1 bg-green-500 text-white rounded-full text-xs font-semibold">
                      Confirmed
                    </span>
                  </div>

                  <p className="text-sm text-gray-700 mb-2">{gig.details}</p>
                  {gig.availability && <p className="text-sm text-gray-600">Availability: {gig.availability}</p>}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl p-6">
          <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Users className="w-6 h-6" />
            All My Applications
          </h3>

          {myGigs.length === 0 ? (
            <div className="text-center py-12">
              <Users className="w-12 h-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-600">No applications yet. Start applying to gigs!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {myGigs.map((gig) => (
                <div key={gig.id} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h4 className="font-bold text-gray-900">Application</h4>
                      <p className="text-sm text-gray-600">Event ID: {gig.eventId}</p>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        gig.status === 'accepted'
                          ? 'bg-green-100 text-green-700'
                          : gig.status === 'rejected'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-yellow-100 text-yellow-700'
                      }`}
                    >
                      {gig.status}
                    </span>
                  </div>

                  <p className="text-sm text-gray-700 mb-2">{gig.details}</p>
                  {gig.availability && <p className="text-sm text-gray-600">Availability: {gig.availability}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showApplicationForm && selectedEvent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-8 max-w-lg w-full">
            <h3 className="text-2xl font-bold text-gray-900 mb-2">Apply for Gig</h3>
            <p className="text-gray-600 mb-6">{selectedEvent.title}</p>

            <form onSubmit={handleApply} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Why are you a good fit?</label>
                <textarea
                  value={applicationData.details}
                  onChange={(e) => setApplicationData({ ...applicationData, details: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  rows={4}
                  placeholder="Tell us about your experience and skills..."
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Your Availability</label>
                <input
                  type="text"
                  value={applicationData.availability}
                  onChange={(e) => setApplicationData({ ...applicationData, availability: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  placeholder="Full day, Morning only, Evening only, etc."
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
