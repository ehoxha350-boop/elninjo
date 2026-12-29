package com.deltasystem.ui;

import androidx.appcompat.app.AppCompatActivity;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;
import android.content.Intent;
import android.os.Bundle;
import android.widget.Button;
import android.widget.Toast;
import com.deltasystem.R;
import com.deltasystem.auth.AuthenticationManager;
import com.deltasystem.network.DeltaAPI;
import org.json.JSONObject;
import java.util.concurrent.Executor;

public class MainActivity extends AppCompatActivity {
    
    private AuthenticationManager authManager;
    private PermissionValidator permissionValidator;
    private DeltaAPI deltaAPI;
    
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);
        
        // Initialize components
        authManager = new AuthenticationManager(this);
        permissionValidator = new PermissionValidator(this);
        deltaAPI = new DeltaAPI(this);
        
        setupUI();
        checkAuthentication();
    }
    
    private void setupUI() {
        Button btnCreateStructure = findViewById(R.id.btn_create_structure);
        Button btnManagePermissions = findViewById(R.id.btn_manage_permissions);
        Button btnViewStructures = findViewById(R.id.btn_view_structures);
        Button btnSettings = findViewById(R.id.btn_settings);
        
        btnCreateStructure.setOnClickListener(v -> {
            if (permissionValidator.canCreateStructure(4)) {
                startActivity(new Intent(this, CreateStructureActivity.class));
            } else {
                Toast.makeText(this, "Insufficient permissions to create structures", 
                    Toast.LENGTH_SHORT).show();
            }
        });
        
        btnManagePermissions.setOnClickListener(v -> {
            startActivity(new Intent(this, PermissionManagerActivity.class));
        });
        
        btnViewStructures.setOnClickListener(v -> {
            startActivity(new Intent(this, DeltaStructureActivity.class));
        });
        
        btnSettings.setOnClickListener(v -> {
            startActivity(new Intent(this, SettingsActivity.class));
        });
    }
    
    private void checkAuthentication() {
        // Check if user is authenticated
        if (!isAuthenticated()) {
            startActivity(new Intent(this, LoginActivity.class));
            finish();
        } else {
            // Load user permissions
            loadUserPermissions();
        }
    }
    
    private boolean isAuthenticated() {
        // Check if valid token exists
        // Implementation depends on your auth system
        return true;
    }
    
    private void loadUserPermissions() {
        new Thread(() -> {
            try {
                // Fetch permissions from server
                Response response = deltaAPI.getUserPermissions();
                if (response.isSuccessful()) {
                    JSONObject permissions = new JSONObject(response.body().string());
                    permissionValidator.updatePermissions(permissions);
                    
                    runOnUiThread(() -> {
                        Toast.makeText(this, "Permissions loaded successfully", 
                            Toast.LENGTH_SHORT).show();
                    });
                }
            } catch (Exception e) {
                e.printStackTrace();
                runOnUiThread(() -> {
                    Toast.makeText(this, "Failed to load permissions", 
                        Toast.LENGTH_SHORT).show();
                });
            }
        }).start();
    }
    
    private void showBiometricPrompt() {
        Executor executor = ContextCompat.getMainExecutor(this);
        BiometricPrompt biometricPrompt = new BiometricPrompt(this,
            executor, new BiometricPrompt.AuthenticationCallback() {
                @Override
                public void onAuthenticationError(int errorCode, CharSequence errString) {
                    super.onAuthenticationError(errorCode, errString);
                    Toast.makeText(MainActivity.this, "Authentication error: " + errString, 
                        Toast.LENGTH_SHORT).show();
                }
                
                @Override
                public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
                    super.onAuthenticationSucceeded(result);
                    Toast.makeText(MainActivity.this, "Authentication succeeded!", 
                        Toast.LENGTH_SHORT).show();
                    
                    // Proceed with delta operations
                    enableDeltaFeatures();
                }
                
                @Override
                public void onAuthenticationFailed() {
                    super.onAuthenticationFailed();
                    Toast.makeText(MainActivity.this, "Authentication failed", 
                        Toast.LENGTH_SHORT).show();
                }
            });
        
        BiometricPrompt.PromptInfo promptInfo = new BiometricPrompt.PromptInfo.Builder()
            .setTitle("Delta System Authentication")
            .setSubtitle("Access your delta structures")
            .setNegativeButtonText("Cancel")
            .build();
        
        biometricPrompt.authenticate(promptInfo);
    }
    
    private void enableDeltaFeatures() {
        // Enable UI elements for delta operations
        runOnUiThread(() -> {
            findViewById(R.id.btn_create_structure).setEnabled(true);
            findViewById(R.id.btn_view_structures).setEnabled(true);
        });
    }
}
