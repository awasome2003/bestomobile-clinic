import { LinkingOptions } from '@react-navigation/native';

export const linking: LinkingOptions<any> = {
  prefixes: ['bestoclinic://', 'https://bestoclinic.com'],
  config: {
    screens: {
      SharedRecordView: 'shared/:token',
      Auth: {
        screens: {
          UnifiedLogin: 'login',
          ClinicCode: {
            path: 'clinic/:code?',
          },
          Register: 'register',
        },
      },
      PatientApp: {
        screens: {
          HomeTab: { screens: { Dashboard: 'patient' } },
          AppointmentsTab: { screens: { AppointmentList: 'patient/appointments' } },
        },
      },
      DoctorApp: {
        screens: {
          HomeTab: { screens: { Dashboard: 'doctor' } },
          ScheduleTab: { screens: { Schedule: 'doctor/schedule' } },
        },
      },
    },
  },
};
