// ─────────────────────────────────────────────
//  BharatAgni – Customer Support Screen (Customer)
// ─────────────────────────────────────────────

import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, StatusBar, TouchableOpacity, Linking, TextInput, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography, Shadows } from '../../theme';
import { AppHeader } from '../../components';

export default function SupportScreen({ navigation }) {
  const insets = useSafeAreaInsets();

  // Report Issue Form State
  const [issueTitle, setIssueTitle] = useState('');
  const [issueDetails, setIssueDetails] = useState('');
  const [isSubmittingIssue, setIsSubmittingIssue] = useState(false);

  // Feedback Form State
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);

  // Live Chat State
  const [isChatActive, setIsChatActive] = useState(false);
  const [chatMessages, setChatMessages] = useState([
    { role: 'support', text: 'Hello! Welcome to BharatAgni Live Chat Support. How can I help you today?' }
  ]);
  const [chatInput, setChatInput] = useState('');

  const handleReportIssue = () => {
    if (!issueTitle.trim() || !issueDetails.trim()) {
      Alert.alert('Missing Info', 'Please enter both the title and details of the issue.');
      return;
    }
    setIsSubmittingIssue(true);
    setTimeout(() => {
      setIsSubmittingIssue(false);
      setIssueTitle('');
      setIssueDetails('');
      Alert.alert('Issue Filed', 'Your issue report has been registered. Support ticket #BA-' + Math.floor(Math.random() * 9000 + 1000) + ' created.');
    }, 1200);
  };

  const handleSendFeedback = () => {
    if (!feedbackText.trim()) {
      Alert.alert('Missing Info', 'Please write some feedback before submitting.');
      return;
    }
    setIsSubmittingFeedback(true);
    setTimeout(() => {
      setIsSubmittingFeedback(false);
      setFeedbackText('');
      Alert.alert('Thank You', 'Thank you for your valuable feedback and suggestions!');
    }, 1000);
  };

  const handleSendChatMessage = () => {
    if (!chatInput.trim()) return;
    const userMsg = chatInput.trim();
    setChatInput('');
    setChatMessages(prev => [...prev, { role: 'user', text: userMsg }]);

    setTimeout(() => {
      setChatMessages(prev => [...prev, { role: 'support', text: 'Thank you for your message. An agent is reviewing your query. For immediate emergency service, please use the red SOS button.' }]);
    }, 1000);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />
      <AppHeader
        title="🎧 Customer Support"
        onBack={() => navigation.goBack()}
        gradColors={Colors.gradSaffron}
      />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* Urgent Emergency Warning */}
        <View style={[styles.card, styles.urgentCard]}>
          <Text style={styles.cardHeaderTitle}>🚨 URGENT EMERGENCY SUPPORT</Text>
          <Text style={styles.urgentText}>
            For life-threatening situations, active fires, or crimes in progress, please use the main red SOS button or contact central helpline directly.
          </Text>
          <TouchableOpacity style={styles.sosButton} onPress={() => Linking.openURL('tel:112')}>
            <Text style={styles.sosButtonText}>📞 CALL NATIONAL HELPLINE (112)</Text>
          </TouchableOpacity>
        </View>

        {/* Live Chat Simulator */}
        <View style={styles.card}>
          <Text style={styles.cardHeaderTitle}>💬 Live Chat Support</Text>
          {!isChatActive ? (
            <TouchableOpacity style={styles.chatStartBtn} onPress={() => setIsChatActive(true)}>
              <Text style={styles.chatStartBtnText}>Start Live Chat</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.chatBox}>
              <View style={styles.chatHeader}>
                <Text style={styles.chatHeaderTitle}>Support Agent Online</Text>
                <TouchableOpacity onPress={() => setIsChatActive(false)}>
                  <Text style={styles.chatCloseText}>Close</Text>
                </TouchableOpacity>
              </View>
              <ScrollView style={styles.chatMessagesScroll} contentContainerStyle={{ gap: 8, padding: 8 }}>
                {chatMessages.map((msg, i) => (
                  <View key={i} style={[styles.chatBubble, msg.role === 'user' ? styles.chatUserBubble : styles.chatSupportBubble]}>
                    <Text style={[styles.chatBubbleText, msg.role === 'user' && { color: '#FFF' }]}>{msg.text}</Text>
                  </View>
                ))}
              </ScrollView>
              <View style={styles.chatInputRow}>
                <TextInput
                  style={styles.chatInputText}
                  placeholder="Type a message..."
                  value={chatInput}
                  onChangeText={setChatInput}
                />
                <TouchableOpacity style={styles.chatSendBtn} onPress={handleSendChatMessage}>
                  <Text style={styles.chatSendBtnText}>Send</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>

        {/* Support Channels */}
        <View style={styles.card}>
          <Text style={styles.cardHeaderTitle}>Support Channels</Text>
          
          <TouchableOpacity style={styles.channelRow} onPress={() => Linking.openURL('mailto:support@bharatagni.in')}>
            <Text style={styles.channelIcon}>✉️</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.channelLabel}>Email Ticket Support</Text>
              <Text style={styles.channelSub}>support@bharatagni.in · Typical response in 2 hours</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={styles.channelRow} onPress={() => Linking.openURL('tel:+918005550199')}>
            <Text style={styles.channelIcon}>📞</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.channelLabel}>24/7 Telephone Helpline</Text>
              <Text style={styles.channelSub}>+91 800 555 0199 · Toll-free emergency hotline</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={styles.channelRow} onPress={() => Linking.openURL('https://wa.me/918005550199')}>
            <Text style={styles.channelIcon}>💬</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.channelLabel}>WhatsApp Support</Text>
              <Text style={styles.channelSub}>+91 800 555 0199 · Instant messaging support</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Report an Issue Form */}
        <View style={styles.card}>
          <Text style={styles.cardHeaderTitle}>⚠️ Report an Issue</Text>
          <Text style={styles.formInstructions}>Report booking delays, billing errors, or technical bugs.</Text>
          
          <TextInput
            style={styles.inputField}
            placeholder="Issue Subject (e.g. Booking Delay)"
            placeholderTextColor={Colors.muted}
            value={issueTitle}
            onChangeText={setIssueTitle}
          />
          <TextInput
            style={[styles.inputField, styles.textAreaField]}
            placeholder="Detailed description of the issue..."
            placeholderTextColor={Colors.muted}
            multiline
            numberOfLines={4}
            value={issueDetails}
            onChangeText={setIssueDetails}
          />
          
          <TouchableOpacity 
            style={[styles.submitBtn, isSubmittingIssue && { opacity: 0.7 }]} 
            onPress={handleReportIssue}
            disabled={isSubmittingIssue}
          >
            <Text style={styles.submitBtnText}>{isSubmittingIssue ? 'Submitting...' : 'Submit Issue'}</Text>
          </TouchableOpacity>
        </View>

        {/* Feedback & Suggestions Form */}
        <View style={styles.card}>
          <Text style={styles.cardHeaderTitle}>✍ Feedback & Suggestions</Text>
          <Text style={styles.formInstructions}>Rate your experience and help us improve BharatAgni.</Text>
          
          {/* Star Selection */}
          <View style={styles.starsRow}>
            {[1, 2, 3, 4, 5].map((star) => (
              <TouchableOpacity key={star} onPress={() => setFeedbackRating(star)}>
                <Text style={[styles.starEmoji, star <= feedbackRating && { color: '#FFB800' }]}>★</Text>
              </TouchableOpacity>
            ))}
          </View>

          <TextInput
            style={[styles.inputField, styles.textAreaField]}
            placeholder="Enter your feedback or suggestions..."
            placeholderTextColor={Colors.muted}
            multiline
            numberOfLines={4}
            value={feedbackText}
            onChangeText={setFeedbackText}
          />
          
          <TouchableOpacity 
            style={[styles.submitBtn, isSubmittingFeedback && { opacity: 0.7 }]} 
            onPress={handleSendFeedback}
            disabled={isSubmittingFeedback}
          >
            <Text style={styles.submitBtnText}>{isSubmittingFeedback ? 'Submitting...' : 'Send Feedback'}</Text>
          </TouchableOpacity>
        </View>

        {/* FAQs */}
        <View style={styles.card}>
          <Text style={styles.cardHeaderTitle}>Frequently Asked Questions (FAQ)</Text>
          
          <FAQItem question="How does the SOS dispatch work?" answer="When you tap SOS, your precise GPS location is sent to our closest responder nodes. An emergency rescue vehicle, ambulance, or patrol car will be dispatched immediately." />
          <FAQItem question="Are there fees for using emergency services?" answer="No. SOS and Emergency coordination services are entirely free for travelers. Partner garages or hotels charge their standard rates, which you can pay inside the app." />
          <FAQItem question="How do I verify a responder?" answer="Every responder has a verified ID badge. You can view their credentials under 'Track Dispatch' inside your active booking screen." />
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

function FAQItem({ question, answer }) {
  const [expanded, setExpanded] = React.useState(false);
  return (
    <TouchableOpacity style={styles.faqItem} onPress={() => setExpanded(!expanded)} activeOpacity={0.7}>
      <View style={styles.faqHeader}>
        <Text style={styles.faqQuestion}>{question}</Text>
        <Text style={styles.faqArrow}>{expanded ? '▲' : '▼'}</Text>
      </View>
      {expanded && <Text style={styles.faqAnswer}>{answer}</Text>}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.yellow },
  scroll: { flex: 1 },
  scrollContent: { padding: 16 },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    ...Shadows.card,
  },
  urgentCard: {
    backgroundColor: '#FFFBE0',
  },
  cardHeaderTitle: {
    fontFamily: Typography.displayBold,
    fontSize: 12.5,
    color: '#000000',
    fontWeight: '900',
    letterSpacing: 0.5,
    marginBottom: 12,
    textTransform: 'uppercase',
  },
  urgentText: {
    fontFamily: Typography.body,
    fontSize: 13,
    color: Colors.red,
    lineHeight: 18.5,
    marginBottom: 14,
  },
  sosButton: {
    backgroundColor: Colors.red,
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    ...Shadows.card,
  },
  sosButtonText: {
    fontFamily: Typography.displayBold,
    fontSize: 11.5,
    color: '#FFFFFF',
    fontWeight: '900',
  },
  chatStartBtn: {
    backgroundColor: Colors.saffron,
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    ...Shadows.card,
  },
  chatStartBtnText: {
    fontFamily: Typography.displayBold,
    fontSize: 12.5,
    color: '#FFFFFF',
    fontWeight: '900',
  },
  chatBox: {
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: 8,
    overflow: 'hidden',
  },
  chatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#F5F5F5',
    padding: 10,
    borderBottomWidth: 1.5,
    borderBottomColor: '#000000',
  },
  chatHeaderTitle: {
    fontFamily: Typography.bodyBold,
    fontSize: 12,
    color: '#000',
  },
  chatCloseText: {
    fontFamily: Typography.bodyBold,
    fontSize: 12,
    color: Colors.muted,
  },
  chatMessagesScroll: {
    height: 160,
    backgroundColor: '#FAF9F6',
  },
  chatBubble: {
    padding: 8,
    borderRadius: 8,
    maxWidth: '85%',
  },
  chatSupportBubble: {
    backgroundColor: '#EAEAEA',
    alignSelf: 'flex-start',
  },
  chatUserBubble: {
    backgroundColor: Colors.saffron,
    alignSelf: 'flex-end',
  },
  chatBubbleText: {
    fontSize: 12,
    fontFamily: Typography.body,
    lineHeight: 16,
    color: '#000',
  },
  chatInputRow: {
    flexDirection: 'row',
    borderTopWidth: 1.5,
    borderTopColor: '#000000',
    backgroundColor: '#FFF',
  },
  chatInputText: {
    flex: 1,
    paddingHorizontal: 10,
    fontSize: 12,
    fontFamily: Typography.body,
    height: 38,
  },
  chatSendBtn: {
    backgroundColor: Colors.saffron,
    paddingHorizontal: 16,
    justifyContent: 'center',
    borderLeftWidth: 1.5,
    borderLeftColor: '#000000',
  },
  chatSendBtnText: {
    fontFamily: Typography.bodyBold,
    fontSize: 12,
    color: '#FFF',
  },
  channelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1.5,
    borderBottomColor: '#F0F0F0',
  },
  channelIcon: {
    fontSize: 22,
    marginRight: 14,
  },
  channelLabel: {
    fontFamily: Typography.bodyBold,
    fontSize: 13,
    color: '#000000',
  },
  channelSub: {
    fontFamily: Typography.body,
    fontSize: 11,
    color: Colors.muted,
    marginTop: 2,
  },
  formInstructions: {
    fontFamily: Typography.body,
    fontSize: 12,
    color: Colors.muted,
    marginBottom: 10,
  },
  inputField: {
    height: 40,
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 13,
    fontFamily: Typography.body,
    backgroundColor: '#FAFAFA',
    marginBottom: 10,
    color: '#000',
  },
  textAreaField: {
    height: 80,
    textAlignVertical: 'top',
    paddingTop: 10,
  },
  submitBtn: {
    backgroundColor: '#000000',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  submitBtnText: {
    fontFamily: Typography.displayBold,
    fontSize: 12.5,
    color: '#FFFFFF',
    fontWeight: '900',
  },
  starsRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 12,
  },
  starEmoji: {
    fontSize: 32,
    color: '#D0D0D0',
  },
  faqItem: {
    paddingVertical: 12,
    borderBottomWidth: 1.5,
    borderBottomColor: '#F0F0F0',
  },
  faqHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  faqQuestion: {
    fontFamily: Typography.bodyBold,
    fontSize: 12.5,
    color: '#000000',
    flex: 1,
    paddingRight: 10,
  },
  faqArrow: {
    fontSize: 10,
    color: Colors.muted,
  },
  faqAnswer: {
    fontFamily: Typography.body,
    fontSize: 12,
    color: '#333333',
    marginTop: 8,
    lineHeight: 17,
  },
});
