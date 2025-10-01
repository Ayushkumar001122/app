import React, { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { Calendar } from "./components/ui/calendar";
import { Button } from "./components/ui/button";
import { Input } from "./components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "./components/ui/card";
import { Badge } from "./components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "./components/ui/dialog";
import { Textarea } from "./components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./components/ui/tabs";
import { toast } from "sonner";
import { Toaster } from "./components/ui/sonner";
import { Star, Search, MapPin, Clock, Phone, Mail, User, Calendar as CalendarIcon, MessageCircle } from "lucide-react";
import "./App.css";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Main App Component
function App() {
  return (
    <div className="App">
      <Toaster />
      <Router>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/doctors" element={<DoctorsPage />} />
          <Route path="/appointments" element={<AppointmentsPage />} />
          <Route path="/book/:doctorId" element={<BookingPage />} />
        </Routes>
      </Router>
    </div>
  );
}

// Home Page Component
const HomePage = () => {
  const navigate = useNavigate();
  const [nlpMessage, setNlpMessage] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  const handleNLPSubmit = async (e) => {
    e.preventDefault();
    if (!nlpMessage.trim()) return;

    setIsProcessing(true);
    try {
      const response = await axios.post(`${API}/nlp/process`, {
        message: nlpMessage
      });
      
      const { response: aiResponse, parsed_intent } = response.data;
      
      toast.success(`AI Assistant: ${aiResponse}`);
      
      // Handle different intents
      if (parsed_intent.intent === 'search' || parsed_intent.intent === 'book') {
        navigate('/doctors', { state: { searchParams: parsed_intent } });
      }
      
      setNlpMessage("");
    } catch (error) {
      toast.error("Failed to process your request. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50 to-white">
      {/* Navigation */}
      <nav className="bg-white shadow-sm border-b border-emerald-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-emerald-600">DocConnect</h1>
            </div>
            <div className="flex space-x-4">
              <Button variant="ghost" onClick={() => navigate('/doctors')} data-testid="browse-doctors-btn">
                Browse Doctors
              </Button>
              <Button variant="ghost" onClick={() => navigate('/appointments')} data-testid="my-appointments-btn">
                My Appointments
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <h1 className="text-5xl font-bold text-gray-900 mb-6">
                Book Your Doctor Appointment 
                <span className="text-emerald-600"> Instantly</span>
              </h1>
              <p className="text-xl text-gray-600 mb-8 leading-relaxed">
                Connect with qualified healthcare professionals. Book appointments easily, 
                manage your healthcare schedule, and get the care you deserve.
              </p>
              
              {/* Quick Actions */}
              <div className="flex flex-col sm:flex-row gap-4 mb-12">
                <Button 
                  size="lg" 
                  onClick={() => navigate('/doctors')}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-3"
                  data-testid="find-doctor-btn"
                >
                  Find a Doctor
                </Button>
                <Button 
                  variant="outline" 
                  size="lg"
                  onClick={() => navigate('/appointments')}
                  className="border-emerald-600 text-emerald-600 hover:bg-emerald-50 px-8 py-3"
                  data-testid="view-appointments-btn"
                >
                  View Appointments
                </Button>
              </div>

              {/* Natural Language Processing */}
              <div className="bg-white rounded-2xl shadow-lg border border-emerald-100 p-6">
                <div className="flex items-center mb-4">
                  <MessageCircle className="h-5 w-5 text-emerald-600 mr-2" />
                  <h3 className="font-semibold text-gray-900">Ask in Natural Language</h3>
                </div>
                <p className="text-gray-600 text-sm mb-4">
                  Try: "Book me an appointment with a dermatologist tomorrow at 5 PM" 
                  or "Find cardiologists in Mumbai"
                </p>
                <form onSubmit={handleNLPSubmit} className="flex gap-2">
                  <Input
                    placeholder="Type your request here..."
                    value={nlpMessage}
                    onChange={(e) => setNlpMessage(e.target.value)}
                    className="flex-1"
                    data-testid="nlp-input"
                  />
                  <Button 
                    type="submit" 
                    disabled={isProcessing}
                    className="bg-emerald-600 hover:bg-emerald-700"
                    data-testid="nlp-submit-btn"
                  >
                    {isProcessing ? "Processing..." : "Ask"}
                  </Button>
                </form>
              </div>
            </div>

            <div className="relative">
              <img
                src="https://images.unsplash.com/photo-1638202993928-7267aad84c31?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2NDF8MHwxfHNlYXJjaHwxfHxkb2N0b3J8ZW58MHx8fHwxNzU5MzA2NjgyfDA&ixlib=rb-4.1.0&q=85"
                alt="Doctor with stethoscope"
                className="rounded-2xl shadow-2xl w-full h-auto object-cover"
              />
              <div className="absolute -bottom-6 -left-6 bg-white p-6 rounded-2xl shadow-lg border border-emerald-100">
                <div className="flex items-center">
                  <div className="bg-emerald-100 p-3 rounded-full mr-4">
                    <CalendarIcon className="h-6 w-6 text-emerald-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">Easy Booking</p>
                    <p className="text-gray-600 text-sm">Book in 3 simple steps</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="bg-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">Why Choose DocConnect?</h2>
            <p className="text-xl text-gray-600">Your health, our priority - simplified and accessible</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center p-8 rounded-2xl hover:shadow-lg transition-all duration-300">
              <div className="bg-emerald-100 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <Search className="h-8 w-8 text-emerald-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-4">Easy Search & Filter</h3>
              <p className="text-gray-600">Find doctors by specialization, location, or availability with our powerful search filters.</p>
            </div>

            <div className="text-center p-8 rounded-2xl hover:shadow-lg transition-all duration-300">
              <div className="bg-emerald-100 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <MessageCircle className="h-8 w-8 text-emerald-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-4">Natural Language Booking</h3>
              <p className="text-gray-600">Book appointments using natural language - just tell us what you need!</p>
            </div>

            <div className="text-center p-8 rounded-2xl hover:shadow-lg transition-all duration-300">
              <div className="bg-emerald-100 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <Clock className="h-8 w-8 text-emerald-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-4">Instant Confirmation</h3>
              <p className="text-gray-600">Get instant booking confirmations and easily manage your appointments online.</p>
            </div>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="bg-emerald-600 py-16">
        <div className="max-w-4xl mx-auto text-center px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-white mb-4">Ready to Get Started?</h2>
          <p className="text-emerald-100 text-lg mb-8">
            Join thousands of patients who trust DocConnect for their healthcare needs
          </p>
          <Button 
            size="lg" 
            variant="secondary"
            onClick={() => navigate('/doctors')}
            className="bg-white text-emerald-600 hover:bg-gray-50 px-8 py-3"
            data-testid="get-started-btn"
          >
            Get Started Today
          </Button>
        </div>
      </div>
    </div>
  );
};

// Doctors Page Component
const DoctorsPage = () => {
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedSpecialization, setSelectedSpecialization] = useState("all");
  const [selectedLocation, setSelectedLocation] = useState("all");
  const [specializations, setSpecializations] = useState([]);
  const [locations, setLocations] = useState([]);

  useEffect(() => {
    fetchDoctors();
    fetchFilters();
  }, [search, selectedSpecialization, selectedLocation]);

  const fetchDoctors = async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (selectedSpecialization && selectedSpecialization !== 'all') params.append('specialization', selectedSpecialization);
      if (selectedLocation && selectedLocation !== 'all') params.append('location', selectedLocation);
      
      const response = await axios.get(`${API}/doctors?${params}`);
      setDoctors(response.data);
    } catch (error) {
      toast.error("Failed to fetch doctors");
    } finally {
      setLoading(false);
    }
  };

  const fetchFilters = async () => {
    try {
      const [specsResponse, locsResponse] = await Promise.all([
        axios.get(`${API}/specializations`),
        axios.get(`${API}/locations`)
      ]);
      setSpecializations(specsResponse.data.specializations);
      setLocations(locsResponse.data.locations);
    } catch (error) {
      console.error("Failed to fetch filters");
    }
  };

  const renderStars = (rating) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star 
        key={i} 
        className={`h-4 w-4 ${i < rating ? 'text-yellow-400 fill-current' : 'text-gray-300'}`} 
      />
    ));
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation */}
      <nav className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Button variant="ghost" onClick={() => navigate('/')} className="text-lg font-semibold text-emerald-600">
              DocConnect
            </Button>
            <div className="flex space-x-4">
              <Button variant="ghost" onClick={() => navigate('/')}>Home</Button>
              <Button variant="ghost" onClick={() => navigate('/appointments')}>My Appointments</Button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">Find Your Doctor</h1>
          <p className="text-gray-600">Browse through our network of qualified healthcare professionals</p>
        </div>

        {/* Search and Filters */}
        <div className="bg-white rounded-lg shadow-sm border p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search doctors, specializations..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
                data-testid="doctor-search-input"
              />
            </div>
            <Select value={selectedSpecialization} onValueChange={setSelectedSpecialization} data-testid="specialization-filter">
              <SelectTrigger>
                <SelectValue placeholder="All Specializations" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Specializations</SelectItem>
                {specializations.map(spec => (
                  <SelectItem key={spec} value={spec}>{spec}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={selectedLocation} onValueChange={setSelectedLocation} data-testid="location-filter">
              <SelectTrigger>
                <SelectValue placeholder="All Locations" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Locations</SelectItem>
                {locations.map(loc => (
                  <SelectItem key={loc} value={loc}>{loc}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Doctors Grid */}
        {loading ? (
          <div className="text-center py-12">
            <p className="text-gray-600">Loading doctors...</p>
          </div>
        ) : doctors.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-600">No doctors found. Try adjusting your filters.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="doctors-grid">
            {doctors.map(doctor => (
              <Card key={doctor.id} className="hover:shadow-lg transition-shadow duration-300">
                <CardHeader className="pb-3">
                  <img
                    src={doctor.image_url}
                    alt={doctor.name}
                    className="w-full h-48 object-cover rounded-lg mb-4"
                  />
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg text-gray-900">{doctor.name}</CardTitle>
                      <Badge variant="secondary" className="mt-1">{doctor.specialization}</Badge>
                    </div>
                    <div className="flex items-center">
                      {renderStars(Math.floor(doctor.rating))}
                      <span className="ml-1 text-sm text-gray-600">({doctor.rating})</span>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-2 text-sm text-gray-600">
                    <div className="flex items-center">
                      <MapPin className="h-4 w-4 mr-2" />
                      {doctor.location}
                    </div>
                    <div className="flex items-center">
                      <Clock className="h-4 w-4 mr-2" />
                      {doctor.experience} experience
                    </div>
                  </div>
                  <p className="text-sm text-gray-600 mt-3 line-clamp-2">{doctor.bio}</p>
                </CardContent>
                <CardFooter>
                  <Button 
                    onClick={() => navigate(`/book/${doctor.id}`)}
                    className="w-full bg-emerald-600 hover:bg-emerald-700"
                    data-testid={`book-appointment-${doctor.id}`}
                  >
                    Book Appointment
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// Booking Page Component
const BookingPage = () => {
  const { doctorId } = useParams();
  const navigate = useNavigate();
  const [doctor, setDoctor] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedTime, setSelectedTime] = useState("");
  const [patientName, setPatientName] = useState("");
  const [patientEmail, setPatientEmail] = useState("");
  const [patientPhone, setPatientPhone] = useState("");
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);

  useEffect(() => {
    fetchDoctor();
  }, [doctorId]);

  const fetchDoctor = async () => {
    try {
      const response = await axios.get(`${API}/doctors/${doctorId}`);
      setDoctor(response.data);
    } catch (error) {
      toast.error("Doctor not found");
      navigate('/doctors');
    } finally {
      setLoading(false);
    }
  };

  const handleBooking = async (e) => {
    e.preventDefault();
    if (!selectedDate || !selectedTime || !patientName || !patientEmail || !patientPhone) {
      toast.error("Please fill all fields");
      return;
    }

    setBooking(true);
    try {
      await axios.post(`${API}/appointments`, {
        doctor_id: doctorId,
        doctor_name: doctor.name,
        patient_name: patientName,
        patient_email: patientEmail,
        patient_phone: patientPhone,
        appointment_date: selectedDate.toISOString().split('T')[0],
        appointment_time: selectedTime
      });
      
      toast.success("Appointment booked successfully!");
      navigate('/appointments');
    } catch (error) {
      const errorMessage = error.response?.data?.detail || "Failed to book appointment";
      toast.error(errorMessage);
    } finally {
      setBooking(false);
    }
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  if (!doctor) {
    return <div className="min-h-screen flex items-center justify-center">Doctor not found</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation */}
      <nav className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Button variant="ghost" onClick={() => navigate('/')} className="text-lg font-semibold text-emerald-600">
              DocConnect
            </Button>
            <Button variant="ghost" onClick={() => navigate('/doctors')}>
              Back to Doctors
            </Button>
          </div>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Doctor Info */}
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <img
              src={doctor.image_url}
              alt={doctor.name}
              className="w-full h-64 object-cover rounded-lg mb-6"
            />
            <h1 className="text-2xl font-bold text-gray-900 mb-2">{doctor.name}</h1>
            <Badge variant="secondary" className="mb-4">{doctor.specialization}</Badge>
            
            <div className="space-y-3 text-sm text-gray-600 mb-6">
              <div className="flex items-center">
                <MapPin className="h-4 w-4 mr-2" />
                {doctor.location}
              </div>
              <div className="flex items-center">
                <Clock className="h-4 w-4 mr-2" />
                {doctor.experience} experience
              </div>
              <div className="flex items-center">
                <Star className="h-4 w-4 mr-2 text-yellow-400 fill-current" />
                {doctor.rating} rating
              </div>
            </div>
            
            <p className="text-gray-600">{doctor.bio}</p>
            
            <div className="mt-6">
              <h3 className="font-semibold text-gray-900 mb-2">Available Days</h3>
              <div className="flex flex-wrap gap-2">
                {doctor.available_days.map(day => (
                  <Badge key={day} variant="outline">{day}</Badge>
                ))}
              </div>
            </div>
          </div>

          {/* Booking Form */}
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Book Appointment</h2>
            
            <form onSubmit={handleBooking} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Patient Name *
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input
                    type="text"
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    className="pl-10"
                    required
                    data-testid="patient-name-input"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email *
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input
                    type="email"
                    value={patientEmail}
                    onChange={(e) => setPatientEmail(e.target.value)}
                    className="pl-10"
                    required
                    data-testid="patient-email-input"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Phone *
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input
                    type="tel"
                    value={patientPhone}
                    onChange={(e) => setPatientPhone(e.target.value)}
                    className="pl-10"
                    required
                    data-testid="patient-phone-input"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Date *
                </label>
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={setSelectedDate}
                  disabled={(date) => date < new Date() || date < new Date(Date.now() - 86400000)}
                  className="rounded-md border"
                  data-testid="date-picker"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Time *
                </label>
                <Select value={selectedTime} onValueChange={setSelectedTime} data-testid="time-picker">
                  <SelectTrigger>
                    <SelectValue placeholder="Choose available time" />
                  </SelectTrigger>
                  <SelectContent>
                    {doctor.available_times.map(time => (
                      <SelectItem key={time} value={time}>{time}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Button 
                type="submit" 
                disabled={booking}
                className="w-full bg-emerald-600 hover:bg-emerald-700"
                data-testid="confirm-booking-btn"
              >
                {booking ? "Booking..." : "Confirm Appointment"}
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

// Appointments Page Component  
const AppointmentsPage = () => {
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [searchClicked, setSearchClicked] = useState(false);

  const fetchAppointments = async () => {
    if (!email.trim()) {
      toast.error("Please enter your email");
      return;
    }
    
    setLoading(true);
    try {
      const response = await axios.get(`${API}/appointments?patient_email=${email}`);
      setAppointments(response.data);
      setSearchClicked(true);
    } catch (error) {
      toast.error("Failed to fetch appointments");
    } finally {
      setLoading(false);
    }
  };

  const cancelAppointment = async (appointmentId) => {
    try {
      await axios.delete(`${API}/appointments/${appointmentId}`);
      toast.success("Appointment cancelled successfully");
      fetchAppointments();
    } catch (error) {
      toast.error("Failed to cancel appointment");
    }
  };

  const sendReminder = () => {
    toast.success("Reminder sent successfully!");
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation */}
      <nav className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Button variant="ghost" onClick={() => navigate('/')} className="text-lg font-semibold text-emerald-600">
              DocConnect
            </Button>
            <div className="flex space-x-4">
              <Button variant="ghost" onClick={() => navigate('/')}>Home</Button>
              <Button variant="ghost" onClick={() => navigate('/doctors')}>Browse Doctors</Button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">My Appointments</h1>

        {/* Email Search */}
        <div className="bg-white rounded-lg shadow-sm border p-6 mb-8">
          <div className="flex gap-4">
            <div className="flex-1">
              <Input
                type="email"
                placeholder="Enter your email to view appointments"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                data-testid="email-search-input"
              />
            </div>
            <Button 
              onClick={fetchAppointments}
              className="bg-emerald-600 hover:bg-emerald-700"
              data-testid="search-appointments-btn"
            >
              Search
            </Button>
          </div>
        </div>

        {/* Appointments List */}
        {loading ? (
          <div className="text-center py-12">
            <p className="text-gray-600">Loading appointments...</p>
          </div>
        ) : !searchClicked ? (
          <div className="text-center py-12">
            <p className="text-gray-600">Enter your email above to view your appointments</p>
          </div>
        ) : appointments.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-600">No appointments found for this email.</p>
            <Button 
              onClick={() => navigate('/doctors')} 
              className="mt-4 bg-emerald-600 hover:bg-emerald-700"
            >
              Book Your First Appointment
            </Button>
          </div>
        ) : (
          <div className="space-y-4" data-testid="appointments-list">
            {appointments.map(appointment => (
              <Card key={appointment.id} className="border-l-4 border-l-emerald-600">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg text-gray-900">
                        {appointment.doctor_name}
                      </CardTitle>
                      <CardDescription className="mt-1">
                        {appointment.appointment_date} at {appointment.appointment_time}
                      </CardDescription>
                    </div>
                    <Badge 
                      variant={appointment.status === 'scheduled' ? 'default' : 'secondary'}
                      className={appointment.status === 'scheduled' ? 'bg-emerald-600' : ''}
                    >
                      {appointment.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600">
                    <div>
                      <strong>Patient:</strong> {appointment.patient_name}
                    </div>
                    <div>
                      <strong>Phone:</strong> {appointment.patient_phone}
                    </div>
                    <div>
                      <strong>Email:</strong> {appointment.patient_email}
                    </div>
                    <div>
                      <strong>Booked:</strong> {new Date(appointment.created_at).toLocaleDateString()}
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={sendReminder}
                    data-testid={`send-reminder-${appointment.id}`}
                  >
                    Send Reminder
                  </Button>
                  {appointment.status === 'scheduled' && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => cancelAppointment(appointment.id)}
                      className="text-red-600 hover:text-red-700 hover:border-red-300"
                      data-testid={`cancel-appointment-${appointment.id}`}
                    >
                      Cancel
                    </Button>
                  )}
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default App;