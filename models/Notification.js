import mongoose from 'mongoose';

const NotificationSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    enum: ["session_request", "accepted", "rejected", "message", "interest", "match"],
    required: true
  },
  message: {
    type: String,
    required: true
  },
  refId: {
    type: String
  },
  refType: {
    type: String,
    enum: ["chat", "session", "discover", "match", "profile"]
  },
  read: {
    type: Boolean,
    default: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

export default mongoose.models.Notification || mongoose.model('Notification', NotificationSchema);
