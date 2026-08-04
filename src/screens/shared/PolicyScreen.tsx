import React from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeScreen } from '../../components/layout/SafeScreen';
import { GradientHeader } from '../../components/ui/GradientHeader';
import { Text } from '../../components/ui';
import { useTheme } from '../../theme/ThemeContext';

export type PolicyType = 'privacy' | 'terms' | 'data-security' | 'data-handling' | 'faq';

const CONTACT =
  'Bestowal Systems and Services Private Limited\nEmail: contact@bestowalsystems.com / hr@bestowalsystems.com\nPhone: +91 94055 30011\nAddress: 2nd Floor, Office No.21, Wadhwani Plaza, Near Ambedkar chowk, Pimpri, Pune, Maharashtra, India - 411018.';

const POLICY_CONFIG: Record<PolicyType, { title: string; intro: string; sections: { heading: string; body: string; category?: string }[] }> = {
  /* ────────────────────────────────────────────
   *  PRIVACY POLICY
   * ──────────────────────────────────────────── */
  privacy: {
    title: 'Privacy Policy',
    intro:
      'Welcome to Besto Clinic ("Company", "we", "our", "us").\n\n' +
      'Besto Clinic is a healthcare SaaS platform that enables clinics, hospitals, doctors, and patients to manage appointments, teleconsultations, and digital prescriptions online.\n\n' +
      'We are committed to protecting your privacy and ensuring that your personal and health information is handled securely and responsibly.\n\n' +
      'By using Besto Clinic, you agree to the terms of this Privacy Policy.',
    sections: [
      {
        heading: 'Information We Collect',
        body:
          'We may collect the following types of information:\n\n' +
          'A. Personal Information\n' +
          '\u2022 Full name\n' +
          '\u2022 Phone number\n' +
          '\u2022 Email address\n' +
          '\u2022 Date of birth\n' +
          '\u2022 Gender\n' +
          '\u2022 Address\n\n' +
          'B. Health Information\n' +
          '\u2022 Medical history (if provided)\n' +
          '\u2022 Consultation details\n' +
          '\u2022 Prescriptions\n' +
          '\u2022 Doctor notes\n' +
          '\u2022 Appointment history\n\n' +
          'C. Technical Information\n' +
          '\u2022 IP address\n' +
          '\u2022 Device type\n' +
          '\u2022 Browser type\n' +
          '\u2022 Operating system\n' +
          '\u2022 Usage data\n' +
          '\u2022 Cookies and tracking data',
      },
      {
        heading: 'How We Use Your Information',
        body:
          'We use your information to:\n\n' +
          '\u2022 Schedule and manage appointments\n' +
          '\u2022 Facilitate telemedicine consultations\n' +
          '\u2022 Generate digital prescriptions\n' +
          '\u2022 Improve platform performance\n' +
          '\u2022 Provide customer support\n' +
          '\u2022 Send appointment reminders and notifications\n' +
          '\u2022 Ensure legal and regulatory compliance',
      },
      {
        heading: 'Data Sharing & Disclosure',
        body:
          'We do not sell your personal or medical data.\n' +
          'We may share data only with:\n\n' +
          '\u2022 Registered doctors and clinics for consultation purposes\n' +
          '\u2022 Service providers (hosting, SMS, email services)\n' +
          '\u2022 Government or legal authorities when required by law\n\n' +
          'All third-party service providers are required to maintain strict confidentiality.',
      },
      {
        heading: 'Data Security',
        body:
          'We implement industry-standard security measures including:\n\n' +
          '\u2022 Encrypted data transmission (SSL)\n' +
          '\u2022 Secure cloud hosting\n' +
          '\u2022 Role-based access controls\n' +
          '\u2022 Regular system monitoring\n\n' +
          'However, no method of transmission over the internet is 100% secure.',
      },
      {
        heading: 'Data Retention',
        body:
          'We retain personal and medical information only for as long as necessary to:\n\n' +
          '\u2022 Provide services\n' +
          '\u2022 Comply with legal obligations\n' +
          '\u2022 Resolve disputes\n\n' +
          'Users may request deletion of their data subject to legal requirements.',
      },
      {
        heading: 'Your Rights',
        body:
          'Depending on applicable laws, you may have the right to:\n\n' +
          '\u2022 Access your personal data\n' +
          '\u2022 Correct inaccurate information\n' +
          '\u2022 Request deletion of your data\n' +
          '\u2022 Withdraw consent\n' +
          '\u2022 Restrict or object to processing\n\n' +
          'To exercise these rights, contact us at:\ncontact@bestowalsystems.com / hr@bestowalsystems.com',
      },
      {
        heading: 'Cookies Policy',
        body:
          'We use cookies to:\n\n' +
          '\u2022 Improve user experience\n' +
          '\u2022 Analyze platform usage\n' +
          '\u2022 Enhance security\n\n' +
          'Users can disable cookies in browser settings.',
      },
      {
        heading: "Children's Privacy",
        body: 'Besto Clinic does not knowingly collect personal data from children under 18 without parental consent.',
      },
      {
        heading: 'Third-Party Links',
        body: 'Our platform may contain links to third-party websites. We are not responsible for their privacy practices.',
      },
      {
        heading: 'Changes to This Policy',
        body: 'We may update this Privacy Policy from time to time. Updates will be posted on this page with a revised effective date.',
      },
      {
        heading: 'Contact Information',
        body: 'If you have any questions regarding this Privacy Policy, please contact:\n\n' + CONTACT,
      },
    ],
  },

  /* ────────────────────────────────────────────
   *  TERMS & CONDITIONS
   * ──────────────────────────────────────────── */
  terms: {
    title: 'Terms & Conditions',
    intro:
      'Welcome to Besto Clinic. These Terms & Conditions ("Terms") govern your access to and use of the Besto Clinic platform, website, and related services.\n\n' +
      'By accessing or using Besto Clinic, you agree to be bound by these Terms.',
    sections: [
      {
        heading: 'About Besto Clinic',
        body:
          'Besto Clinic is a healthcare technology SaaS platform that enables:\n\n' +
          '\u2022 Online appointment booking\n' +
          '\u2022 Telemedicine consultations\n' +
          '\u2022 Digital prescription management\n' +
          '\u2022 Clinic and hospital appointment management\n\n' +
          'Besto Clinic is a technology service provider and does not provide medical advice or medical treatment directly.',
      },
      {
        heading: 'User Eligibility',
        body:
          'By using this platform, you confirm that:\n\n' +
          '\u2022 You are at least 18 years old, or using the platform under parental/guardian supervision.\n' +
          '\u2022 You provide accurate and complete information during registration.\n' +
          '\u2022 You will use the platform only for lawful purposes.',
      },
      {
        heading: 'Account Registration',
        body:
          '\u2022 Users must create an account to access certain services.\n' +
          '\u2022 You are responsible for maintaining the confidentiality of your login credentials.\n' +
          '\u2022 You are responsible for all activities under your account.\n' +
          '\u2022 We reserve the right to suspend or terminate accounts that violate these Terms.',
      },
      {
        heading: 'Services Provided',
        body:
          'Besto Clinic provides a digital platform for:\n\n' +
          '\u2022 Connecting patients with registered doctors\n' +
          '\u2022 Booking appointments\n' +
          '\u2022 Facilitating video consultations\n' +
          '\u2022 Managing digital prescriptions\n\n' +
          'We do not guarantee:\n\n' +
          '\u2022 Availability of specific doctors\n' +
          '\u2022 Accuracy of medical advice given by doctors\n' +
          '\u2022 Immediate response in emergency situations\n\n' +
          'For medical emergencies, users must contact local emergency services directly.',
      },
      {
        heading: 'Doctor Responsibility',
        body:
          'Doctors and healthcare providers using Besto Clinic:\n\n' +
          '\u2022 Must hold valid medical licenses.\n' +
          '\u2022 Are solely responsible for medical advice, diagnosis, and prescriptions issued.\n' +
          '\u2022 Must comply with applicable medical laws and telemedicine regulations.\n\n' +
          'Besto Clinic is not liable for medical decisions made by doctors.',
      },
      {
        heading: 'Payments & Fees',
        body:
          '\u2022 Consultation fees are determined by individual clinics/doctors.\n' +
          '\u2022 Platform service charges (if applicable) will be clearly displayed.\n' +
          '\u2022 Besto Clinic reserves the right to modify pricing with prior notice.',
      },
      {
        heading: 'User Conduct',
        body:
          'Users agree not to:\n\n' +
          '\u2022 Provide false or misleading medical information\n' +
          '\u2022 Misuse teleconsultation services\n' +
          '\u2022 Attempt to hack, disrupt, or damage the platform\n' +
          '\u2022 Upload harmful, abusive, or unlawful content\n\n' +
          'Violation may result in account suspension or legal action.',
      },
      {
        heading: 'Privacy & Data Protection',
        body: 'Use of the platform is also governed by our Privacy Policy.\nWe implement security measures to protect user data; however, no digital platform is completely secure.',
      },
      {
        heading: 'Intellectual Property',
        body:
          'All content, software, branding, logos, and technology used in Besto Clinic are the intellectual property of Besto Clinic.\n' +
          'Users may not copy, distribute, or modify platform content without written permission.',
      },
      {
        heading: 'Limitation of Liability',
        body:
          'Besto Clinic:\n\n' +
          '\u2022 Is not responsible for medical outcomes\n' +
          '\u2022 Is not liable for indirect, incidental, or consequential damages\n' +
          '\u2022 Does not guarantee uninterrupted access to the platform\n\n' +
          'Use of the platform is at your own risk.',
      },
      {
        heading: 'Termination',
        body:
          'We reserve the right to:\n\n' +
          '\u2022 Suspend or terminate accounts\n' +
          '\u2022 Restrict access\n' +
          '\u2022 Remove content\n\n' +
          'If a user violates these Terms or applicable laws.',
      },
      {
        heading: 'Changes to Terms',
        body: 'We may update these Terms from time to time. Continued use of the platform after updates constitutes acceptance of revised Terms.',
      },
      {
        heading: 'Governing Law',
        body: 'These Terms shall be governed by the laws of India.\nAny disputes shall be subject to the jurisdiction of courts located in Pune.',
      },
      {
        heading: 'Contact Information',
        body: 'For any questions regarding these Terms:\n\n' + CONTACT,
      },
    ],
  },

  /* ────────────────────────────────────────────
   *  DATA SECURITY & USAGE POLICY
   * ──────────────────────────────────────────── */
  'data-security': {
    title: 'Data Security & Usage',
    intro:
      'This Data Security & Usage Policy explains how Besto Clinic collects, processes, stores, protects, and uses personal and health-related information on its platform.\n\n' +
      'Besto Clinic is committed to maintaining the confidentiality, integrity, and availability of user data.',
    sections: [
      {
        heading: 'Scope',
        body:
          'This policy applies to:\n\n' +
          '\u2022 Patients using the platform\n' +
          '\u2022 Doctors and healthcare providers\n' +
          '\u2022 Clinics and hospitals\n' +
          '\u2022 Employees and authorized personnel\n' +
          '\u2022 Third-party service providers',
      },
      {
        heading: 'Types of Data Collected',
        body:
          'A. Personal Information\n' +
          '\u2022 Name\n' +
          '\u2022 Phone number\n' +
          '\u2022 Email address\n' +
          '\u2022 Address\n' +
          '\u2022 Date of birth\n' +
          '\u2022 Gender\n\n' +
          'B. Health & Medical Data\n' +
          '\u2022 Appointment history\n' +
          '\u2022 Consultation records\n' +
          '\u2022 Prescriptions\n' +
          '\u2022 Medical history (if provided)\n' +
          '\u2022 Doctor notes\n\n' +
          'C. Technical & Usage Data\n' +
          '\u2022 IP address\n' +
          '\u2022 Device type\n' +
          '\u2022 Browser type\n' +
          '\u2022 Operating system\n' +
          '\u2022 Usage data\n' +
          '\u2022 Cookies and tracking data',
      },
      {
        heading: 'Purpose of Data Usage',
        body:
          'We use collected data strictly for:\n\n' +
          '\u2022 Appointment scheduling and management\n' +
          '\u2022 Telemedicine consultations\n' +
          '\u2022 Prescription generation\n' +
          '\u2022 Improving system performance\n' +
          '\u2022 Customer support\n' +
          '\u2022 Legal and regulatory compliance\n' +
          '\u2022 Fraud prevention and system security\n\n' +
          'We do not sell personal or medical data to third parties.',
      },
      {
        heading: 'Data Security Measures',
        body:
          'Besto Clinic implements industry-standard security controls, including:\n\n' +
          'Encryption\n' +
          '\u2022 SSL/TLS encryption for data in transit\n' +
          '\u2022 Encrypted storage for sensitive medical data\n\n' +
          'Access Control\n' +
          '\u2022 Role-based access permissions\n' +
          '\u2022 Multi-factor authentication for admin access\n' +
          '\u2022 Secure login authentication\n\n' +
          'Infrastructure Security\n' +
          '\u2022 Secure cloud hosting\n' +
          '\u2022 Regular vulnerability testing\n' +
          '\u2022 Firewall protection\n' +
          '\u2022 Continuous monitoring\n\n' +
          'Internal Policies\n' +
          '\u2022 Confidentiality agreements for employees\n' +
          '\u2022 Restricted access to sensitive information\n' +
          '\u2022 Regular security audits',
      },
      {
        heading: 'Data Storage & Retention',
        body:
          '\u2022 Data is stored on secure servers.\n' +
          '\u2022 Medical records are retained as per applicable healthcare regulations.\n' +
          '\u2022 Data is deleted or anonymized when no longer required, subject to legal obligations.\n' +
          '\u2022 Users may request deletion of their data, subject to medical record retention laws.',
      },
      {
        heading: 'Data Sharing',
        body:
          'We may share data only with:\n\n' +
          '\u2022 Registered doctors and clinics for medical purposes\n' +
          '\u2022 Payment gateway providers for transactions\n' +
          '\u2022 Hosting and IT service providers\n' +
          '\u2022 Legal authorities when required by law\n\n' +
          'All third-party vendors are contractually obligated to maintain confidentiality and data protection standards.',
      },
      {
        heading: 'User Responsibilities',
        body:
          'Users must:\n\n' +
          '\u2022 Provide accurate information\n' +
          '\u2022 Maintain confidentiality of login credentials\n' +
          '\u2022 Report any suspected unauthorized access\n' +
          '\u2022 Avoid misuse of medical consultation features',
      },
      {
        heading: 'Data Breach Policy',
        body:
          'In the event of a data breach:\n\n' +
          '\u2022 Immediate investigation will be conducted\n' +
          '\u2022 Affected users will be notified as required by law\n' +
          '\u2022 Corrective measures will be implemented\n' +
          '\u2022 Authorities will be informed if legally required',
      },
      {
        heading: 'Compliance',
        body:
          'Besto Clinic aims to comply with applicable data protection and healthcare regulations, including:\n\n' +
          '\u2022 Digital Personal Data Protection Act, 2023 (India)\n' +
          '\u2022 IT Act, 2000 (India)\n' +
          '\u2022 Telemedicine Practice Guidelines (India)\n' +
          '\u2022 GDPR (if applicable)\n' +
          '\u2022 HIPAA standards (if operating in the USA)',
      },
      {
        heading: 'Policy Updates',
        body: 'We reserve the right to update this policy periodically. Updates will be posted on our platform with a revised effective date.',
      },
      {
        heading: 'Contact',
        body: 'For data protection-related queries:\n\n' + CONTACT,
      },
    ],
  },

  /* ────────────────────────────────────────────
   *  DATA HANDLING & CONFIDENTIALITY GUIDELINES
   * ──────────────────────────────────────────── */
  'data-handling': {
    title: 'Data Handling & Confidentiality',
    intro:
      'These guidelines define how Besto Clinic handles, processes, stores, and protects patient information to ensure confidentiality, integrity, and compliance with applicable healthcare and data protection laws.\n\n' +
      'Patient medical information is classified as Sensitive Personal Data and must be handled with the highest level of security.',
    sections: [
      {
        heading: 'Scope',
        body:
          'These guidelines apply to:\n\n' +
          '\u2022 Employees and staff\n' +
          '\u2022 Developers and IT administrators\n' +
          '\u2022 Clinics and hospitals using the platform\n' +
          '\u2022 Doctors and healthcare providers\n' +
          '\u2022 Third-party service providers',
      },
      {
        heading: 'Classification of Patient Information',
        body:
          'Patient information includes but is not limited to:\n\n' +
          'A. Personal Identifiers\n' +
          '\u2022 Name\n' +
          '\u2022 Contact details\n' +
          '\u2022 Date of birth\n' +
          '\u2022 Address\n' +
          '\u2022 Identification details\n\n' +
          'B. Medical Information\n' +
          '\u2022 Consultation records\n' +
          '\u2022 Diagnosis\n' +
          '\u2022 Prescriptions\n' +
          '\u2022 Lab reports\n' +
          '\u2022 Medical history\n' +
          '\u2022 Teleconsultation recordings (if applicable)\n\n' +
          'All such information is treated as Confidential Information.',
      },
      {
        heading: 'Data Collection Principles',
        body:
          'Besto Clinic follows these principles:\n\n' +
          '\u2022 Data Minimization \u2013 Collect only necessary information\n' +
          '\u2022 Purpose Limitation \u2013 Use data only for healthcare and operational purposes\n' +
          '\u2022 Lawful Processing \u2013 Obtain proper user consent\n' +
          '\u2022 Transparency \u2013 Inform users how their data is used',
      },
      {
        heading: 'Confidentiality Obligations',
        body:
          'Internal Confidentiality\n' +
          '\u2022 All employees must sign confidentiality agreements.\n' +
          '\u2022 Access to patient data is restricted on a need-to-know basis.\n' +
          '\u2022 Role-based access control is enforced.\n' +
          '\u2022 Administrative access is logged and monitored.\n\n' +
          'Doctor & Clinic Responsibility\n' +
          'Doctors and clinics using Besto Clinic:\n' +
          '\u2022 Must maintain confidentiality of patient data.\n' +
          '\u2022 Must not download, share, or misuse patient records.\n' +
          '\u2022 Must comply with applicable telemedicine and medical regulations.',
      },
      {
        heading: 'Secure Data Handling Practices',
        body:
          'A. Data in Transit\n' +
          '\u2022 Encrypted using SSL/TLS protocols.\n\n' +
          'B. Data at Rest\n' +
          '\u2022 Encrypted storage for medical records.\n' +
          '\u2022 Secure cloud infrastructure.\n\n' +
          'C. Authentication & Access\n' +
          '\u2022 Strong password policies\n' +
          '\u2022 Multi-factor authentication for admins\n' +
          '\u2022 Automatic session timeouts\n\n' +
          'D. Logging & Monitoring\n' +
          '\u2022 System logs maintained for access tracking\n' +
          '\u2022 Suspicious activity monitoring\n' +
          '\u2022 Regular security audits',
      },
      {
        heading: 'Data Sharing Restrictions',
        body:
          'Patient data may only be shared:\n\n' +
          '\u2022 Between patient and consulting doctor\n' +
          '\u2022 With authorized clinic staff\n' +
          '\u2022 With payment processors (limited data only)\n' +
          '\u2022 With authorities if legally required\n\n' +
          'Patient data will never be sold or used for advertising without explicit consent.',
      },
      {
        heading: 'Data Retention & Disposal',
        body:
          '\u2022 Medical records are retained as required by applicable laws.\n' +
          '\u2022 Data no longer required will be securely deleted or anonymized.\n' +
          '\u2022 Disposal methods include secure digital wiping and access revocation.',
      },
      {
        heading: 'Breach Reporting',
        body:
          'In case of suspected data breach:\n\n' +
          '\u2022 Immediate internal escalation\n' +
          '\u2022 Security investigation\n' +
          '\u2022 User notification as required by law\n' +
          '\u2022 Corrective and preventive measures implemented',
      },
      {
        heading: 'Employee Training',
        body:
          'Besto Clinic ensures:\n\n' +
          '\u2022 Regular data protection training\n' +
          '\u2022 Awareness of confidentiality obligations\n' +
          '\u2022 Security best practices training for technical teams',
      },
      {
        heading: 'Prohibited Activities',
        body:
          'Strictly prohibited:\n\n' +
          '\u2022 Unauthorized access to patient records\n' +
          '\u2022 Sharing login credentials\n' +
          '\u2022 Downloading patient databases\n' +
          '\u2022 Using patient data for personal gain\n' +
          '\u2022 Accessing records without legitimate purpose\n\n' +
          'Violations may result in termination and legal action.',
      },
      {
        heading: 'Compliance',
        body:
          'These guidelines are aligned with:\n\n' +
          '\u2022 Digital Personal Data Protection Act, 2023 (India)\n' +
          '\u2022 IT Act, 2000 (India)\n' +
          '\u2022 Telemedicine Practice Guidelines (India)',
      },
      {
        heading: 'Contact for Data Protection Concerns',
        body: 'For confidentiality or data protection concerns:\n\n' + CONTACT,
      },
    ],
  },

  /* ────────────────────────────────────────────
   *  FREQUENTLY ASKED QUESTIONS
   * ──────────────────────────────────────────── */
  faq: {
    title: 'FAQs',
    intro: 'Besto Clinic \u2013 Frequently Asked Questions (FAQs)',
    sections: [
      // ── For Patients ──
      {
        heading: 'What is Besto Clinic?',
        body: 'Besto Clinic is a digital healthcare platform that allows patients to book appointments, consult doctors online, and receive digital prescriptions from registered clinics and hospitals.',
        category: 'For Patients',
      },
      {
        heading: 'How do I book an appointment?',
        body: 'You can log in to Besto Clinic, choose your preferred doctor or clinic, select an available time slot, and confirm your appointment online.',
      },
      {
        heading: 'Can I consult a doctor online?',
        body: 'Yes. Besto Clinic offers telemedicine services, including video consultations, allowing you to consult doctors from the comfort of your home.',
      },
      {
        heading: 'Will I receive a prescription online?',
        body: 'Yes. After consultation, the doctor can issue a digital prescription through the platform, which you can download or access anytime.',
      },
      {
        heading: 'Is my medical information secure?',
        body: 'Yes. Besto Clinic uses encryption and secure cloud infrastructure to protect your personal and medical information.',
      },
      {
        heading: 'Can I access my previous prescriptions?',
        body: 'Yes. Your consultation history and prescriptions are stored securely and can be accessed anytime from your account.',
      },
      {
        heading: 'Is Besto Clinic free to use?',
        body: 'Registration may be free, but consultation fees are determined by individual doctors or clinics.',
      },
      {
        heading: 'Can I cancel or reschedule an appointment?',
        body: 'Yes. Appointments can be canceled or rescheduled based on the clinic\u2019s cancellation policy.',
      },
      {
        heading: 'Do I need to install an app?',
        body: 'Besto Clinic may be available via web platform and/or mobile application, depending on service availability.',
      },
      // ── For Clinics & Hospitals ──
      {
        heading: 'What is Besto Clinic for healthcare providers?',
        body: 'Besto Clinic is a SaaS platform that helps clinics and hospitals manage appointments, teleconsultations, and digital prescriptions efficiently.',
        category: 'For Clinics & Hospitals',
      },
      {
        heading: 'How does Besto Clinic help reduce administrative workload?',
        body: 'It automates appointment scheduling, patient record management, and prescription generation, reducing manual paperwork.',
      },
      {
        heading: 'Does Besto Clinic support telemedicine compliance?',
        body: 'The platform is designed to support teleconsultation workflows aligned with applicable telemedicine guidelines. However, doctors are responsible for ensuring regulatory compliance.',
      },
      {
        heading: 'Is patient data encrypted?',
        body: 'Yes. Data is encrypted during transmission and stored securely using industry-standard security measures.',
      },
      {
        heading: 'Can we customize appointment slots?',
        body: 'Yes. Clinics can configure doctor availability, working hours, and appointment slots.',
      },
      {
        heading: 'Does Besto Clinic provide analytics or reports?',
        body: 'Yes. Clinics can access appointment data and performance insights to improve operational efficiency.',
      },
      {
        heading: 'Is technical support available?',
        body: 'Yes. Besto Clinic provides customer and technical support for onboarding and ongoing usage.',
      },
      {
        heading: 'How do we get started?',
        body: 'You can contact our team for a demo and onboarding process tailored to your clinic or hospital.',
      },
    ],
  },
};

export function PolicyScreen() {
  const { colors, spacing: s } = useTheme();
  const navigation = useNavigation();
  const route = useRoute<any>();
  const policyType: PolicyType = route.params?.type ?? 'privacy';
  const config = POLICY_CONFIG[policyType];

  return (
    <SafeScreen noPadding>
      <GradientHeader height={140}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <MaterialCommunityIcons name="arrow-left" size={24} color="#ffffff" />
          </TouchableOpacity>
          <Text variant="h2" color="#fff">{config.title}</Text>
        </View>
      </GradientHeader>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 100 }}
      >
        {/* Intro */}
        <Text variant="body" color={colors.textSecondary} style={{ marginBottom: s.lg, lineHeight: 22 }}>
          {config.intro}
        </Text>

        {config.sections.map((section, i) => (
          <View key={section.heading}>
            {section.category && (
              <Text variant="h3" style={{ marginBottom: s.md, marginTop: i > 0 ? s.lg : 0 }}>
                {section.category}
              </Text>
            )}
            <View style={{ marginBottom: s.lg }}>
              <Text variant="h4" style={{ marginBottom: s.sm }}>
                {i + 1}. {section.heading}
              </Text>
              <Text variant="body" color={colors.textSecondary} style={{ lineHeight: 22 }}>
                {section.body}
              </Text>
            </View>
          </View>
        ))}

        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <Text variant="caption" color={colors.textTertiary} align="center" style={{ marginTop: s.md }}>
          Bestowal Systems and Services Private Limited
        </Text>
      </ScrollView>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  headerContent: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -8,
    marginBottom: 8,
  },
  divider: {
    height: 1,
    marginVertical: 8,
  },
});
