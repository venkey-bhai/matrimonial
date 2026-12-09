import * as DocumentPicker from 'expo-document-picker';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ScreenContainer } from '@/components/ScreenContainer';
import {
  createAdminProfile,
  extractBiodataWithAi,
  type Gender,
  type MaritalStatus,
  type PickedFileAsset,
} from '@/constants/api';
import { useAdminAuth } from '@/constants/AuthContext';

const MARITAL_OPTIONS: { value: MaritalStatus; label: string }[] = [
  { value: 'NeverMarried', label: 'Never Married' },
  { value: 'Divorced', label: 'Divorced' },
  { value: 'Widowed', label: 'Widowed' },
  { value: 'AwaitingDivorce', label: 'Awaiting Divorce' },
];

export default function CreateProfileScreen() {
  const router = useRouter();
  const { token } = useAdminAuth();

  // AI Auto-Fill state
  const [aiFile, setAiFile] = useState<PickedFileAsset | null>(null);
  const [extractingAi, setExtractingAi] = useState(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);

  // 1. Personal Information
  const [fullName, setFullName] = useState('');
  const [gender, setGender] = useState<Gender>('Female');
  const [dateOfBirth, setDateOfBirth] = useState('1997-05-15');
  const [maritalStatus, setMaritalStatus] =
    useState<MaritalStatus>('NeverMarried');
  const [heightCm, setHeightCm] = useState('');
  const [complexion, setComplexion] = useState('');
  const [religion, setReligion] = useState('Hindu');
  const [caste, setCaste] = useState('');
  const [subCaste, setSubCaste] = useState('');
  const [gothram, setGothram] = useState('');
  const [starNakshatra, setStarNakshatra] = useState('');
  const [motherTongue, setMotherTongue] = useState('Tamil');
  const [education, setEducation] = useState('');
  const [occupation, setOccupation] = useState('');
  const [annualIncome, setAnnualIncome] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [country, setCountry] = useState('India');
  const [contactPhone, setContactPhone] = useState('');
  const [aboutMe, setAboutMe] = useState('');

  // 2. Parents & Family Details
  const [fatherName, setFatherName] = useState('');
  const [fatherOccupation, setFatherOccupation] = useState('');
  const [motherName, setMotherName] = useState('');
  const [motherOccupation, setMotherOccupation] = useState('');
  const [familyType, setFamilyType] = useState('Nuclear');
  const [familyValues, setFamilyValues] = useState('Moderate');
  const [nativePlace, setNativePlace] = useState('');
  const [familyDetails, setFamilyDetails] = useState('');

  // 3. Siblings Details
  const [brothersCount, setBrothersCount] = useState('0');
  const [marriedBrothersCount, setMarriedBrothersCount] = useState('0');
  const [sistersCount, setSistersCount] = useState('0');
  const [marriedSistersCount, setMarriedSistersCount] = useState('0');
  const [siblingsDetails, setSiblingsDetails] = useState('');

  // 4. Partner Requirements
  const [partnerPreferences, setPartnerPreferences] = useState('');

  // 5. Documents & Publish
  const [jathagamFile, setJathagamFile] = useState<PickedFileAsset | null>(
    null
  );
  const [photoFiles, setPhotoFiles] = useState<PickedFileAsset[]>([]);
  const [isPublished, setIsPublished] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  if (!token) {
    return (
      <ScreenContainer>
        <View style={styles.card}>
          <Text style={styles.sectionHeader}>Administrator Access Required</Text>
          <Text style={styles.muted}>
            Sign in as Administrator to create new matrimonial profiles.
          </Text>
          <Pressable
            onPress={() => router.replace('/(tabs)/admin')}
            style={styles.primaryBtn}
          >
            <Text style={styles.btnText}>Go to Admin Login</Text>
          </Pressable>
        </View>
      </ScreenContainer>
    );
  }

  async function pickBiodataForAi() {
    const res = await DocumentPicker.getDocumentAsync({
      type: [
        'application/pdf',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'image/*',
      ],
      copyToCacheDirectory: true,
    });
    if (!res.canceled && res.assets[0]) {
      const a = res.assets[0];
      setAiFile({
        uri: a.uri,
        name: a.name,
        mimeType: a.mimeType,
        file: (a as unknown as { file?: File }).file,
      });
      setAiNotice(null);
    }
  }

  async function handleExtractAi() {
    if (!token || !aiFile) return;
    setExtractingAi(true);
    setError(null);
    setAiNotice(null);

    try {
      const extracted = await extractBiodataWithAi(token, aiFile);
      if (extracted.fullName) setFullName(extracted.fullName);
      if (extracted.gender) setGender(extracted.gender);
      if (extracted.dateOfBirth) setDateOfBirth(extracted.dateOfBirth);
      if (extracted.maritalStatus) setMaritalStatus(extracted.maritalStatus);
      if (extracted.heightCm) setHeightCm(String(extracted.heightCm));
      if (extracted.complexion) setComplexion(extracted.complexion);
      if (extracted.religion) setReligion(extracted.religion);
      if (extracted.caste) setCaste(extracted.caste);
      if (extracted.subCaste) setSubCaste(extracted.subCaste);
      if (extracted.gothram) setGothram(extracted.gothram);
      if (extracted.starNakshatra) setStarNakshatra(extracted.starNakshatra);
      if (extracted.motherTongue) setMotherTongue(extracted.motherTongue);
      if (extracted.education) setEducation(extracted.education);
      if (extracted.occupation) setOccupation(extracted.occupation);
      if (extracted.annualIncome) setAnnualIncome(extracted.annualIncome);
      if (extracted.city) setCity(extracted.city);
      if (extracted.state) setStateName(extracted.state);
      if (extracted.contactPhone) setContactPhone(extracted.contactPhone);
      if (extracted.aboutMe) setAboutMe(extracted.aboutMe);
      if (extracted.fatherName) setFatherName(extracted.fatherName);
      if (extracted.fatherOccupation)
        setFatherOccupation(extracted.fatherOccupation);
      if (extracted.motherName) setMotherName(extracted.motherName);
      if (extracted.motherOccupation)
        setMotherOccupation(extracted.motherOccupation);
      if (extracted.familyType) setFamilyType(extracted.familyType);
      if (extracted.familyValues) setFamilyValues(extracted.familyValues);
      if (extracted.nativePlace) setNativePlace(extracted.nativePlace);
      if (extracted.brothersCount !== null && extracted.brothersCount !== undefined)
        setBrothersCount(String(extracted.brothersCount));
      if (
        extracted.marriedBrothersCount !== null &&
        extracted.marriedBrothersCount !== undefined
      )
        setMarriedBrothersCount(String(extracted.marriedBrothersCount));
      if (extracted.sistersCount !== null && extracted.sistersCount !== undefined)
        setSistersCount(String(extracted.sistersCount));
      if (
        extracted.marriedSistersCount !== null &&
        extracted.marriedSistersCount !== undefined
      )
        setMarriedSistersCount(String(extracted.marriedSistersCount));
      if (extracted.siblingsDetails)
        setSiblingsDetails(extracted.siblingsDetails);
      if (extracted.partnerPreferences)
        setPartnerPreferences(extracted.partnerPreferences);

      const warnText =
        extracted.warnings.length > 0
          ? ` Warnings: ${extracted.warnings.join(' ')}`
          : '';
      setAiNotice(
        `Extracted fields from "${aiFile.name}". Review below before saving.${warnText}`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'AI biodata extraction failed.'
      );
    } finally {
      setExtractingAi(false);
    }
  }

  async function pickJathagam() {
    const res = await DocumentPicker.getDocumentAsync({
      type: ['application/pdf', 'image/*'],
      copyToCacheDirectory: true,
    });
    if (!res.canceled && res.assets[0]) {
      const a = res.assets[0];
      setJathagamFile({
        uri: a.uri,
        name: a.name,
        mimeType: a.mimeType,
        file: (a as unknown as { file?: File }).file,
      });
    }
  }

  async function pickPhotos() {
    const res = await DocumentPicker.getDocumentAsync({
      type: ['image/*'],
      multiple: true,
      copyToCacheDirectory: true,
    });
    if (!res.canceled && res.assets.length > 0) {
      const picked = res.assets.slice(0, 10).map((a) => ({
        uri: a.uri,
        name: a.name,
        mimeType: a.mimeType,
        file: (a as unknown as { file?: File }).file,
      }));
      setPhotoFiles(picked);
    }
  }

  async function handleSubmit() {
    if (!token) return;
    setError(null);
    setSuccess(null);

    if (
      !fullName.trim() ||
      !dateOfBirth.trim() ||
      !religion.trim() ||
      !motherTongue.trim() ||
      !education.trim() ||
      !occupation.trim() ||
      !city.trim() ||
      !stateName.trim()
    ) {
      setError('Please fill all mandatory fields marked with *.');
      return;
    }

    if (!jathagamFile) {
      setError('Jathagam document is mandatory.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createAdminProfile(
        token,
        {
          fullName: fullName.trim(),
          gender,
          dateOfBirth: dateOfBirth.trim(),
          maritalStatus,
          heightCm: heightCm ? Number(heightCm) : null,
          complexion: complexion.trim() || undefined,
          religion: religion.trim(),
          caste: caste.trim() || undefined,
          subCaste: subCaste.trim() || undefined,
          gothram: gothram.trim() || undefined,
          starNakshatra: starNakshatra.trim() || undefined,
          motherTongue: motherTongue.trim(),
          education: education.trim(),
          occupation: occupation.trim(),
          annualIncome: annualIncome.trim() || undefined,
          city: city.trim(),
          state: stateName.trim(),
          country: country.trim() || 'India',
          contactPhone: contactPhone.trim() || undefined,
          aboutMe: aboutMe.trim() || undefined,
          fatherName: fatherName.trim() || undefined,
          fatherOccupation: fatherOccupation.trim() || undefined,
          motherName: motherName.trim() || undefined,
          motherOccupation: motherOccupation.trim() || undefined,
          familyType: familyType || undefined,
          familyValues: familyValues || undefined,
          nativePlace: nativePlace.trim() || undefined,
          familyDetails: familyDetails.trim() || undefined,
          brothersCount: Number(brothersCount || 0),
          marriedBrothersCount: Number(marriedBrothersCount || 0),
          sistersCount: Number(sistersCount || 0),
          marriedSistersCount: Number(marriedSistersCount || 0),
          siblingsDetails: siblingsDetails.trim() || undefined,
          partnerPreferences: partnerPreferences.trim() || undefined,
          isPublished,
        },
        jathagamFile,
        photoFiles
      );

      setSuccess(`Profile ${created.profileCode} created successfully.`);
      router.replace({
        pathname: '/profile/[id]',
        params: { id: created.id },
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to create profile.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ScreenContainer>
      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {success ? (
        <View style={styles.successBox}>
          <Text style={styles.successText}>{success}</Text>
        </View>
      ) : null}

      {/* AI Auto-Fill Section */}
      <View style={styles.aiCard}>
        <Text style={styles.sectionHeader}>
          AI Auto-Fill from Biodata (Optional)
        </Text>
        <Text style={styles.muted}>
          Upload PDF, DOCX, or Image (Tamil or English) to prefill fields.
        </Text>
        <View style={styles.row}>
          <Pressable
            onPress={() => void pickBiodataForAi()}
            style={styles.secondaryBtn}
          >
            <Text style={styles.btnText}>
              {aiFile ? aiFile.name : 'Choose Biodata File'}
            </Text>
          </Pressable>
          <Pressable
            disabled={!aiFile || extractingAi}
            onPress={() => void handleExtractAi()}
            style={[
              styles.primaryBtn,
              (!aiFile || extractingAi) && styles.disabled,
            ]}
          >
            {extractingAi ? (
              <ActivityIndicator color="#1F2937" size="small" />
            ) : (
              <Text style={styles.btnText}>Extract &amp; Auto-Fill</Text>
            )}
          </Pressable>
        </View>
        {aiNotice ? <Text style={styles.noticeText}>{aiNotice}</Text> : null}
      </View>

      {/* 1. Personal Information */}
      <View style={styles.card}>
        <Text style={styles.sectionHeader}>1. Personal Information</Text>

        <Text style={styles.label}>Full Name *</Text>
        <TextInput
          value={fullName}
          onChangeText={setFullName}
          placeholder="Candidate full name"
          placeholderTextColor="#9CA3AF"
          style={styles.input}
        />

        <Text style={styles.label}>Gender *</Text>
        <View style={styles.row}>
          {(['Female', 'Male'] as Gender[]).map((g) => (
            <Pressable
              key={g}
              onPress={() => setGender(g)}
              style={[styles.chip, gender === g && styles.chipActive]}
            >
              <Text style={styles.chipText}>{g}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>Date of Birth * (YYYY-MM-DD)</Text>
        <TextInput
          value={dateOfBirth}
          onChangeText={setDateOfBirth}
          placeholder="1997-05-15"
          placeholderTextColor="#9CA3AF"
          style={styles.input}
        />

        <Text style={styles.label}>Marital Status *</Text>
        <View style={styles.row}>
          {MARITAL_OPTIONS.map((opt) => (
            <Pressable
              key={opt.value}
              onPress={() => setMaritalStatus(opt.value)}
              style={[
                styles.chip,
                maritalStatus === opt.value && styles.chipActive,
              ]}
            >
              <Text style={styles.chipText}>{opt.label}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.twoCol}>
          <View style={styles.col}>
            <Text style={styles.label}>Height (cm)</Text>
            <TextInput
              value={heightCm}
              onChangeText={setHeightCm}
              keyboardType="numeric"
              placeholder="168"
              placeholderTextColor="#9CA3AF"
              style={styles.input}
            />
          </View>
          <View style={styles.col}>
            <Text style={styles.label}>Complexion</Text>
            <TextInput
              value={complexion}
              onChangeText={setComplexion}
              placeholder="Fair / Wheatish"
              placeholderTextColor="#9CA3AF"
              style={styles.input}
            />
          </View>
        </View>

        <View style={styles.twoCol}>
          <View style={styles.col}>
            <Text style={styles.label}>Religion *</Text>
            <TextInput
              value={religion}
              onChangeText={setReligion}
              placeholder="Hindu"
              placeholderTextColor="#9CA3AF"
              style={styles.input}
            />
          </View>
          <View style={styles.col}>
            <Text style={styles.label}>Caste</Text>
            <TextInput
              value={caste}
              onChangeText={setCaste}
              placeholder="Caste"
              placeholderTextColor="#9CA3AF"
              style={styles.input}
            />
          </View>
        </View>

        <View style={styles.twoCol}>
          <View style={styles.col}>
            <Text style={styles.label}>Sub-Caste</Text>
            <TextInput
              value={subCaste}
              onChangeText={setSubCaste}
              placeholder="Sub-caste"
              placeholderTextColor="#9CA3AF"
              style={styles.input}
            />
          </View>
          <View style={styles.col}>
            <Text style={styles.label}>Gothram</Text>
            <TextInput
              value={gothram}
              onChangeText={setGothram}
              placeholder="Gothram"
              placeholderTextColor="#9CA3AF"
              style={styles.input}
            />
          </View>
        </View>

        <View style={styles.twoCol}>
          <View style={styles.col}>
            <Text style={styles.label}>Star / Nakshatra</Text>
            <TextInput
              value={starNakshatra}
              onChangeText={setStarNakshatra}
              placeholder="Rohini"
              placeholderTextColor="#9CA3AF"
              style={styles.input}
            />
          </View>
          <View style={styles.col}>
            <Text style={styles.label}>Mother Tongue *</Text>
            <TextInput
              value={motherTongue}
              onChangeText={setMotherTongue}
              placeholder="Tamil"
              placeholderTextColor="#9CA3AF"
              style={styles.input}
            />
          </View>
        </View>

        <Text style={styles.label}>Education *</Text>
        <TextInput
          value={education}
          onChangeText={setEducation}
          placeholder="B.E / MCA / MBA"
          placeholderTextColor="#9CA3AF"
          style={styles.input}
        />

        <Text style={styles.label}>Occupation *</Text>
        <TextInput
          value={occupation}
          onChangeText={setOccupation}
          placeholder="Software Engineer"
          placeholderTextColor="#9CA3AF"
          style={styles.input}
        />

        <View style={styles.twoCol}>
          <View style={styles.col}>
            <Text style={styles.label}>Annual Income</Text>
            <TextInput
              value={annualIncome}
              onChangeText={setAnnualIncome}
              placeholder="12 LPA"
              placeholderTextColor="#9CA3AF"
              style={styles.input}
            />
          </View>
          <View style={styles.col}>
            <Text style={styles.label}>Contact Phone</Text>
            <TextInput
              value={contactPhone}
              onChangeText={setContactPhone}
              keyboardType="phone-pad"
              placeholder="+91 98XXXXXXXX"
              placeholderTextColor="#9CA3AF"
              style={styles.input}
            />
          </View>
        </View>

        <View style={styles.twoCol}>
          <View style={styles.col}>
            <Text style={styles.label}>City *</Text>
            <TextInput
              value={city}
              onChangeText={setCity}
              placeholder="Chennai"
              placeholderTextColor="#9CA3AF"
              style={styles.input}
            />
          </View>
          <View style={styles.col}>
            <Text style={styles.label}>State *</Text>
            <TextInput
              value={stateName}
              onChangeText={setStateName}
              placeholder="Tamil Nadu"
              placeholderTextColor="#9CA3AF"
              style={styles.input}
            />
          </View>
        </View>

        <Text style={styles.label}>Country *</Text>
        <TextInput
          value={country}
          onChangeText={setCountry}
          placeholder="India"
          placeholderTextColor="#9CA3AF"
          style={styles.input}
        />

        <Text style={styles.label}>About Candidate</Text>
        <TextInput
          value={aboutMe}
          onChangeText={setAboutMe}
          multiline
          numberOfLines={3}
          placeholder="Brief introduction..."
          placeholderTextColor="#9CA3AF"
          style={[styles.input, styles.textArea]}
        />
      </View>

      {/* 2. Parents & Siblings Details */}
      <View style={styles.card}>
        <Text style={styles.sectionHeader}>
          2. Parents &amp; Siblings Details
        </Text>

        <View style={styles.twoCol}>
          <View style={styles.col}>
            <Text style={styles.label}>Father&apos;s Name</Text>
            <TextInput
              value={fatherName}
              onChangeText={setFatherName}
              style={styles.input}
            />
          </View>
          <View style={styles.col}>
            <Text style={styles.label}>Father&apos;s Occupation</Text>
            <TextInput
              value={fatherOccupation}
              onChangeText={setFatherOccupation}
              style={styles.input}
            />
          </View>
        </View>

        <View style={styles.twoCol}>
          <View style={styles.col}>
            <Text style={styles.label}>Mother&apos;s Name</Text>
            <TextInput
              value={motherName}
              onChangeText={setMotherName}
              style={styles.input}
            />
          </View>
          <View style={styles.col}>
            <Text style={styles.label}>Mother&apos;s Occupation</Text>
            <TextInput
              value={motherOccupation}
              onChangeText={setMotherOccupation}
              style={styles.input}
            />
          </View>
        </View>

        <Text style={styles.label}>Family Type</Text>
        <View style={styles.row}>
          {['Nuclear', 'Joint'].map((ft) => (
            <Pressable
              key={ft}
              onPress={() => setFamilyType(ft)}
              style={[styles.chip, familyType === ft && styles.chipActive]}
            >
              <Text style={styles.chipText}>{ft}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>Family Values</Text>
        <View style={styles.row}>
          {['Traditional', 'Moderate', 'Liberal'].map((fv) => (
            <Pressable
              key={fv}
              onPress={() => setFamilyValues(fv)}
              style={[styles.chip, familyValues === fv && styles.chipActive]}
            >
              <Text style={styles.chipText}>{fv}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>Native Place</Text>
        <TextInput
          value={nativePlace}
          onChangeText={setNativePlace}
          style={styles.input}
        />

        <Text style={styles.label}>Family Background Notes</Text>
        <TextInput
          value={familyDetails}
          onChangeText={setFamilyDetails}
          multiline
          style={[styles.input, styles.textArea]}
        />

        <View style={styles.twoCol}>
          <View style={styles.col}>
            <Text style={styles.label}>Brothers</Text>
            <TextInput
              value={brothersCount}
              onChangeText={setBrothersCount}
              keyboardType="numeric"
              style={styles.input}
            />
          </View>
          <View style={styles.col}>
            <Text style={styles.label}>Married Brothers</Text>
            <TextInput
              value={marriedBrothersCount}
              onChangeText={setMarriedBrothersCount}
              keyboardType="numeric"
              style={styles.input}
            />
          </View>
        </View>

        <View style={styles.twoCol}>
          <View style={styles.col}>
            <Text style={styles.label}>Sisters</Text>
            <TextInput
              value={sistersCount}
              onChangeText={setSistersCount}
              keyboardType="numeric"
              style={styles.input}
            />
          </View>
          <View style={styles.col}>
            <Text style={styles.label}>Married Sisters</Text>
            <TextInput
              value={marriedSistersCount}
              onChangeText={setMarriedSistersCount}
              keyboardType="numeric"
              style={styles.input}
            />
          </View>
        </View>

        <Text style={styles.label}>Siblings Details</Text>
        <TextInput
          value={siblingsDetails}
          onChangeText={setSiblingsDetails}
          multiline
          style={[styles.input, styles.textArea]}
        />
      </View>

      {/* 3. Partner Preferences */}
      <View style={styles.card}>
        <Text style={styles.sectionHeader}>
          3. Partner Requirements &amp; Expectations
        </Text>
        <TextInput
          value={partnerPreferences}
          onChangeText={setPartnerPreferences}
          multiline
          numberOfLines={3}
          placeholder="Expected education, profession, location, values..."
          placeholderTextColor="#9CA3AF"
          style={[styles.input, styles.textArea]}
        />
      </View>

      {/* 4. Documents & Publish */}
      <View style={styles.card}>
        <Text style={styles.sectionHeader}>4. Jathagam &amp; Photos</Text>

        <Text style={styles.label}>Jathagam Document * (Mandatory — PDF / Image)</Text>
        <View style={styles.row}>
          <Pressable
            onPress={() => void pickJathagam()}
            style={styles.secondaryBtn}
          >
            <Text style={styles.btnText}>
              {jathagamFile ? jathagamFile.name : 'Select Jathagam File'}
            </Text>
          </Pressable>
          {jathagamFile ? (
            <Pressable
              onPress={() => setJathagamFile(null)}
              style={styles.clearBtn}
            >
              <Text style={styles.clearBtnText}>Clear</Text>
            </Pressable>
          ) : null}
        </View>

        <Text style={styles.label}>Person Photos (Optional — up to 10)</Text>
        <View style={styles.row}>
          <Pressable
            onPress={() => void pickPhotos()}
            style={styles.secondaryBtn}
          >
            <Text style={styles.btnText}>
              {photoFiles.length > 0
                ? `${photoFiles.length} image(s) selected`
                : 'Select Photo(s)'}
            </Text>
          </Pressable>
          {photoFiles.length > 0 ? (
            <Pressable
              onPress={() => setPhotoFiles([])}
              style={styles.clearBtn}
            >
              <Text style={styles.clearBtnText}>Clear</Text>
            </Pressable>
          ) : null}
        </View>

        <View style={styles.switchRow}>
          <Text style={styles.label}>Publish immediately on Profiles page</Text>
          <Switch
            value={isPublished}
            onValueChange={setIsPublished}
            trackColor={{ false: '#E5E7EB', true: '#FACC15' }}
            thumbColor="#1F2937"
          />
        </View>

        <Pressable
          disabled={submitting}
          onPress={() => void handleSubmit()}
          style={[styles.submitBtn, submitting && styles.disabled]}
        >
          {submitting ? (
            <ActivityIndicator color="#1F2937" />
          ) : (
            <Text style={styles.submitBtnText}>Create Profile</Text>
          )}
        </Pressable>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  aiCard: {
    backgroundColor: '#FEF9C3',
    borderColor: '#FACC15',
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    gap: 10,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FDE68A',
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 10,
  },
  sectionHeader: {
    backgroundColor: '#FEF9C3',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 13,
    fontWeight: '800',
    color: '#1F2937',
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1F2937',
    marginTop: 4,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FDE68A',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: '#1F2937',
  },
  textArea: {
    minHeight: 72,
    textAlignVertical: 'top',
  },
  twoCol: {
    flexDirection: 'row',
    gap: 10,
  },
  col: {
    flex: 1,
    gap: 4,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
  },
  chip: {
    borderColor: '#FDE68A',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    backgroundColor: '#FFFFFF',
  },
  chipActive: {
    backgroundColor: '#FEF08A',
    borderColor: '#FACC15',
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1F2937',
  },
  primaryBtn: {
    backgroundColor: '#FEF08A',
    borderColor: '#FACC15',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 9,
    alignItems: 'center',
  },
  secondaryBtn: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FACC15',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  clearBtn: {
    backgroundColor: '#DC2626',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  clearBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  btnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1F2937',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  submitBtn: {
    backgroundColor: '#FEF08A',
    borderColor: '#FACC15',
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 8,
  },
  submitBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1F2937',
  },
  muted: {
    fontSize: 12,
    color: '#4B5563',
  },
  noticeText: {
    fontSize: 12,
    color: '#1F2937',
    fontWeight: '600',
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  errorText: {
    color: '#991B1B',
    fontSize: 12,
    fontWeight: '600',
  },
  successBox: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  successText: {
    color: '#065F46',
    fontSize: 12,
    fontWeight: '600',
  },
  disabled: {
    opacity: 0.55,
  },
});
