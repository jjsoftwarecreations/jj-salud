package com.jjsoftwarecreations.nucleo;

import android.security.keystore.KeyGenParameterSpec;

import java.io.InputStream;
import java.io.OutputStream;
import java.security.Key;
import java.security.KeyStoreSpi;
import java.security.Provider;
import java.security.SecureRandom;
import java.security.Security;
import java.security.cert.Certificate;
import java.security.spec.AlgorithmParameterSpec;
import java.util.Collections;
import java.util.Date;
import java.util.Enumeration;
import java.util.HashMap;
import java.util.Map;

import javax.crypto.KeyGeneratorSpi;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;

/** Un AndroidKeyStore de mentira, que guarda las llaves en memoria: en la computadora no hay chip. */
public final class ChipFalso extends Provider {
    static final Map<String, SecretKey> LLAVES = new HashMap<>();

    public ChipFalso() {
        super("AndroidKeyStore", 1.0, "prueba");
        put("KeyStore.AndroidKeyStore", Almacen.class.getName());
        put("KeyGenerator.AES", Generador.class.getName());
    }

    static void poner() {
        if (Security.getProvider("AndroidKeyStore") == null) Security.addProvider(new ChipFalso());
        LLAVES.clear();
    }

    public static final class Generador extends KeyGeneratorSpi {
        private String alias;

        @Override protected void engineInit(SecureRandom r) { }
        @Override protected void engineInit(int n, SecureRandom r) { }
        @Override protected void engineInit(AlgorithmParameterSpec s, SecureRandom r) { alias = ((KeyGenParameterSpec) s).getKeystoreAlias(); }

        @Override
        protected SecretKey engineGenerateKey() {
            SecretKey k = new SecretKeySpec(Cofre.azar(32), "AES");
            LLAVES.put(alias, k);
            return k;
        }
    }

    public static final class Almacen extends KeyStoreSpi {
        @Override public Key engineGetKey(String a, char[] p) { return LLAVES.get(a); }
        @Override public void engineDeleteEntry(String a) { LLAVES.remove(a); }
        @Override public boolean engineContainsAlias(String a) { return LLAVES.containsKey(a); }
        @Override public boolean engineIsKeyEntry(String a) { return LLAVES.containsKey(a); }
        @Override public int engineSize() { return LLAVES.size(); }
        @Override public Enumeration<String> engineAliases() { return Collections.enumeration(LLAVES.keySet()); }
        @Override public Date engineGetCreationDate(String a) { return new Date(); }

        // Lo que la app no usa.
        @Override public void engineLoad(InputStream i, char[] p) { }
        @Override public void engineStore(OutputStream o, char[] p) { }
        @Override public Certificate[] engineGetCertificateChain(String a) { return null; }
        @Override public Certificate engineGetCertificate(String a) { return null; }
        @Override public void engineSetKeyEntry(String a, Key k, char[] p, Certificate[] c) { }
        @Override public void engineSetKeyEntry(String a, byte[] k, Certificate[] c) { }
        @Override public void engineSetCertificateEntry(String a, Certificate c) { }
        @Override public boolean engineIsCertificateEntry(String a) { return false; }
        @Override public String engineGetCertificateAlias(Certificate c) { return null; }
    }
}
