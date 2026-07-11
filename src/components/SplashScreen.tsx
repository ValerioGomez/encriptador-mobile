import React, { useEffect } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  Dimensions,
  StatusBar,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  withSequence,
  Easing,
  runOnJS,
} from 'react-native-reanimated';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

// Logo size cuando está centrado (grande)
const LOGO_SIZE    = SCREEN_W * 0.72;
// Logo size final en la parte superior (pequeño)
const LOGO_SMALL   = SCREEN_W * 0.30;
// Altura del logo pequeño en la parte superior (con padding)
const TOP_LOGO_H   = LOGO_SMALL + 24;

const COLORS = {
  bg:      '#F2F2F2',
  dark:    '#0D0D0D',
  primary: '#F2811D',
  accent:  '#A64732',
  muted:   '#A69586',
};

interface SplashScreenProps {
  onFinish: () => void;
}

export default function SplashScreenComponent({ onFinish }: SplashScreenProps) {
  // El logo usa posicionamiento absoluto con top calculado para que arranque centrado
  const LOGO_START_TOP = (SCREEN_H - LOGO_SIZE) / 2;
  // Posición final: pegado al borde superior
  const LOGO_END_TOP   = 12;
  // translateY necesario para moverlo del centro al borde
  const LOGO_DELTA_Y   = LOGO_END_TOP - LOGO_START_TOP;

  // Logo anim
  const logoOpacity    = useSharedValue(0);
  const logoTranslateY = useSharedValue(0);
  const logoScale      = useSharedValue(1);   // escala final pequeño/grande
  const logoBounce     = useSharedValue(0.85); // escala inicial bounce

  // Glow
  const glowOpacity = useSharedValue(0);

  // Texto
  const titleOpacity       = useSharedValue(0);
  const titleTranslateX    = useSharedValue(-90);
  const subtitleOpacity    = useSharedValue(0);
  const subtitleTranslateX = useSharedValue(90);
  const authorsOpacity     = useSharedValue(0);
  const authorsTranslateX  = useSharedValue(-90);
  const courseOpacity      = useSharedValue(0);
  const courseTranslateX   = useSharedValue(90);
  const teacherOpacity     = useSharedValue(0);
  const teacherTranslateX  = useSharedValue(-90);
  const footerOpacity      = useSharedValue(0);
  const footerTranslateY   = useSharedValue(28);
  const dividerScale       = useSharedValue(0);

  useEffect(() => {
    const ease = Easing.out(Easing.cubic);

    // 1) Logo aparece con bounce
    logoOpacity.value = withTiming(1, { duration: 550, easing: ease });
    logoBounce.value = withSequence(
      withTiming(1.07, { duration: 550, easing: ease }),
      withTiming(1.0,  { duration: 280, easing: ease }),
    );

    // 2) Glow pulsante
    glowOpacity.value = withDelay(650, withSequence(
      withTiming(0.45, { duration: 450 }),
      withTiming(0.10, { duration: 450 }),
      withTiming(0.35, { duration: 450 }),
      withTiming(0,    { duration: 350 }),
    ));

    // 3) Logo sube al borde SUPERIOR y se encoge — ambas en paralelo
    logoTranslateY.value = withDelay(1550,
      withTiming(LOGO_DELTA_Y, { duration: 680, easing: Easing.inOut(Easing.cubic) })
    );
    logoScale.value = withDelay(1550,
      withTiming(LOGO_SMALL / LOGO_SIZE, { duration: 680, easing: Easing.inOut(Easing.cubic) })
    );

    // 4) Divisor
    dividerScale.value = withDelay(2050, withTiming(1, { duration: 450, easing: ease }));

    // 5–9) Textos con entrada alternada izq/der
    const show = (opacity: any, translate: any, delay: number) => {
      opacity.value   = withDelay(delay, withTiming(1, { duration: 480 }));
      translate.value = withDelay(delay, withTiming(0, { duration: 480, easing: ease }));
    };
    show(titleOpacity,    titleTranslateX,    2150);
    show(subtitleOpacity, subtitleTranslateX, 2400);
    show(authorsOpacity,  authorsTranslateX,  2650);
    show(courseOpacity,   courseTranslateX,   2900);
    show(teacherOpacity,  teacherTranslateX,  3150);

    footerOpacity.value   = withDelay(3400, withTiming(1, { duration: 480 }));
    footerTranslateY.value = withDelay(3400, withTiming(0, { duration: 480, easing: ease }));

    // Fin
    const timer = setTimeout(() => runOnJS(onFinish)(), 5100);
    return () => clearTimeout(timer);
  }, []);

  // Estilos animados
  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [
      { translateY: logoTranslateY.value },
      { scale: logoBounce.value * logoScale.value },
    ],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
  }));

  const mkTitleStyle = (opacity: any, tx: any) =>
    useAnimatedStyle(() => ({
      opacity: opacity.value,
      transform: [{ translateX: tx.value }],
    }));

  const titleStyle    = mkTitleStyle(titleOpacity,    titleTranslateX);
  const subtitleStyle = mkTitleStyle(subtitleOpacity, subtitleTranslateX);
  const authorsStyle  = mkTitleStyle(authorsOpacity,  authorsTranslateX);
  const courseStyle   = mkTitleStyle(courseOpacity,   courseTranslateX);
  const teacherStyle  = mkTitleStyle(teacherOpacity,  teacherTranslateX);

  const footerStyle = useAnimatedStyle(() => ({
    opacity: footerOpacity.value,
    transform: [{ translateY: footerTranslateY.value }],
  }));

  const dividerStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: dividerScale.value }],
    opacity: dividerScale.value,
  }));

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.bg} />

      {/* Glow detrás del logo (sólo mientras está grande/centrado) */}
      <Animated.View style={[styles.glowCenter, glowStyle]} />

      {/* Logo — posición absoluta, empieza centrado y sube al borde */}
      <Animated.View style={[styles.logoWrapper, { top: LOGO_START_TOP }, logoStyle]}>
        <Image
          source={require('../logo.png')}
          style={styles.logo}
          resizeMode="contain"
        />
      </Animated.View>

      {/* Contenido textual — empieza justo debajo del logo pequeño final */}
      <View style={[styles.contentArea, { top: TOP_LOGO_H + 16 }]}>

        <Animated.View style={[styles.titleBlock, titleStyle]}>
          <Text style={styles.titleText}>SISTEMA DE CIFRADO DE MENSAJES</Text>
          <Text style={styles.titleTextSub}>PARA DISPOSITIVOS MÓVILES</Text>
        </Animated.View>

        <Animated.View style={[styles.divider, dividerStyle]} />

        <Animated.View style={[styles.block, subtitleStyle]}>
          <Text style={styles.quoteText}>
            {'"'}Método César con Variantes:{'\n'}Trama, Transposición y Números Primos{'"'}
          </Text>
        </Animated.View>

        <Animated.View style={[styles.dividerThin, dividerStyle]} />

        <Animated.View style={[styles.block, authorsStyle]}>
          <Text style={styles.sectionLabel}>AUTORES</Text>
          <Text style={styles.authorName}>GOMEZ ALCOS, ELMER VALERIO</Text>
          <Text style={styles.authorName}>POMPILLA YEPEZ, BERZEO</Text>
          <Text style={styles.authorName}>SERRANO QUISPE, MAURO</Text>
        </Animated.View>

        <Animated.View style={[styles.block, courseStyle]}>
          <Text style={styles.sectionLabel}>CURSO</Text>
          <Text style={styles.courseText}>CRIPTOGRAFÍA, PROTECCIÓN DE DATOS Y PRIVACIDAD</Text>
        </Animated.View>

        <Animated.View style={[styles.block, teacherStyle]}>
          <Text style={styles.sectionLabel}>DOCENTE</Text>
          <Text style={styles.teacherText}>MG. MIGUEL ANGEL DEL POZO MATA</Text>
        </Animated.View>

        <Animated.View style={[styles.footer, footerStyle]}>
          <View style={styles.accentBar} />
          <Text style={styles.footerText}>LIMA, PERÚ  ·  2026</Text>
        </Animated.View>

      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
    overflow: 'hidden',
  },

  // Glow centrado en la pantalla (coincide con logo grande)
  glowCenter: {
    position: 'absolute',
    width:  LOGO_SIZE * 1.2,
    height: LOGO_SIZE * 1.2,
    borderRadius: LOGO_SIZE * 0.6,
    backgroundColor: COLORS.primary,
    alignSelf: 'center',
    top: (SCREEN_H - LOGO_SIZE * 1.2) / 2,
    zIndex: 1,
  },

  // Logo: posición absoluta, top se inyecta inline
  logoWrapper: {
    position: 'absolute',
    alignSelf: 'center',
    zIndex: 10,
  },
  logo: {
    width:  LOGO_SIZE,
    height: LOGO_SIZE,
  },

  // Contenido: empieza debajo del logo pequeño final (top inyectado inline)
  contentArea: {
    position: 'absolute',
    left:  0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 28,
    paddingBottom: 36,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    zIndex: 5,
  },

  titleBlock: { alignItems: 'center', marginBottom: 2 },
  titleText: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.dark,
    textAlign: 'center',
    letterSpacing: 1.2,
  },
  titleTextSub: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.accent,
    textAlign: 'center',
    letterSpacing: 0.8,
    marginTop: 2,
  },

  divider: {
    height: 3,
    width: '88%',
    backgroundColor: COLORS.primary,
    borderRadius: 2,
    marginVertical: 5,
  },
  dividerThin: {
    height: 1,
    width: '65%',
    backgroundColor: COLORS.muted,
    borderRadius: 1,
    marginVertical: 3,
    opacity: 0.45,
  },

  block: { alignItems: 'center', marginVertical: 1 },
  quoteText: {
    fontSize: 11,
    color: COLORS.muted,
    fontStyle: 'italic',
    textAlign: 'center',
    lineHeight: 16,
  },
  sectionLabel: {
    fontSize: 8,
    fontWeight: '900',
    color: COLORS.primary,
    letterSpacing: 2.5,
    marginBottom: 3,
  },
  authorName: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.dark,
    textAlign: 'center',
    letterSpacing: 0.4,
  },
  courseText: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.dark,
    textAlign: 'center',
    letterSpacing: 0.4,
  },
  teacherText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.accent,
    textAlign: 'center',
    letterSpacing: 0.4,
  },

  footer: { alignItems: 'center', marginTop: 6 },
  accentBar: {
    width: 36,
    height: 3,
    backgroundColor: COLORS.accent,
    borderRadius: 2,
    marginBottom: 5,
  },
  footerText: {
    fontSize: 9,
    fontWeight: '700',
    color: COLORS.muted,
    letterSpacing: 2,
  },
});
