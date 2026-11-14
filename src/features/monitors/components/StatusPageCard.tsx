import { useEffect, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { ApiError } from '@/shared/api/errors';
import { env } from '@/shared/config/env';
import { Text } from '@/shared/components';
import { theme } from '@/shared/theme';

import { loadStatusPage, saveStatusPage } from '../api';

export function StatusPageCard() {
  const [slug, setSlug] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [path, setPath] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadStatusPage()
      .then((page) => {
        if (page?.slug) {
          setSlug(page.slug);
          setCompanyName(page.companyName);
          setPath(page.publicPath);
        }
      })
      .catch((cause: unknown) => setError(cause instanceof ApiError ? cause.message : 'Status page is unavailable.'));
  }, []);

  return (
    <View style={{ gap: theme.spacing.sm, marginBottom: theme.spacing.md }}>
      <Text variant="title">Public status page</Text>
      <TextInput
        accessibilityLabel="Company name"
        value={companyName}
        onChangeText={setCompanyName}
        placeholder="Company name"
        placeholderTextColor={theme.colors.textMuted}
        style={{ color: theme.colors.text, borderColor: theme.colors.border, borderWidth: 1, borderRadius: 8, padding: 8 }}
      />
      <TextInput
        accessibilityLabel="Status page address"
        value={slug}
        onChangeText={setSlug}
        autoCapitalize="none"
        placeholder="company-name"
        placeholderTextColor={theme.colors.textMuted}
        style={{ color: theme.colors.text, borderColor: theme.colors.border, borderWidth: 1, borderRadius: 8, padding: 8 }}
      />
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          setError(null);
          saveStatusPage(slug.trim().toLowerCase(), companyName.trim())
            .then((page) => setPath(page.publicPath))
            .catch((cause: unknown) => setError(cause instanceof ApiError ? cause.message : 'Could not save the status page.'));
        }}
      >
        <Text variant="body">Save status page</Text>
      </Pressable>
      {path ? <Text variant="body">{`${env.apiUrl}${path}`}</Text> : null}
      {error ? <Text variant="body">{error}</Text> : null}
    </View>
  );
}
