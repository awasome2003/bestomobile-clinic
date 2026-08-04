import React from 'react';
import { View, StyleSheet } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { CollapsibleSection } from '../ui/CollapsibleSection';
import { Text } from '../ui/Text';
import { Button } from '../ui/Button';
import { useTheme } from '../../theme/ThemeContext';

interface Attachment {
  _id?: string;
  fileName?: string;
  fileUrl?: string;
  fileType?: string;
  uploadedAt?: string;
}

interface Props {
  attachments: Attachment[];
  uploading: boolean;
  onUpload: () => void;
}

export function AttachmentsSection({ attachments, uploading, onUpload }: Props) {
  const { colors, radius: r } = useTheme();
  return (
    <CollapsibleSection
      title="Attachments"
      icon="paperclip"
      iconColor={colors.info}
      iconBg={colors.infoLight}
      badge={attachments.length || undefined}
    >
      {attachments.length === 0 ? (
        <View style={styles.empty}>
          <MaterialCommunityIcons name="file-upload-outline" size={28} color={colors.textDisabled} />
          <Text variant="bodySmall" color={colors.textTertiary} style={{ marginTop: 6 }}>No attachments yet</Text>
        </View>
      ) : (
        attachments.map((att, i) => (
          <View key={att._id || i} style={[styles.attachRow, { borderBottomColor: colors.border }]}>
            <MaterialCommunityIcons
              name={att.fileType?.includes('pdf') ? 'file-pdf-box' : 'file-image'}
              size={20}
              color={att.fileType?.includes('pdf') ? colors.error : colors.info}
            />
            <Text variant="bodySmall" style={{ marginLeft: 8, flex: 1 }} numberOfLines={1}>
              {att.fileName || 'Attachment'}
            </Text>
          </View>
        ))
      )}
      <Button
        title={uploading ? 'Uploading...' : 'Attach File'}
        variant="outline"
        onPress={onUpload}
        loading={uploading}
        fullWidth
        size="sm"
        style={{ marginTop: 8, borderRadius: r.full }}
        leftIcon={<MaterialCommunityIcons name="plus" size={16} color={colors.primary} />}
      />
    </CollapsibleSection>
  );
}

const styles = StyleSheet.create({
  empty: { alignItems: 'center', paddingVertical: 12 },
  attachRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
