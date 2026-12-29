package com.deltasystem.ui;

import androidx.appcompat.app.AppCompatActivity;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;
import android.os.Bundle;
import android.view.View;
import android.widget.*;
import com.deltasystem.R;
import com.deltasystem.delta.PermissionValidator;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import java.util.ArrayList;
import java.util.List;

public class PermissionManagerActivity extends AppCompatActivity {
    
    private RecyclerView rvPermissions;
    private PermissionAdapter adapter;
    private List<PermissionItem> permissionList;
    private PermissionValidator permissionValidator;
    
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_permission_manager);
        
        permissionValidator = new PermissionValidator(this);
        initializeViews();
        loadPermissions();
    }
    
    private void initializeViews() {
        rvPermissions = findViewById(R.id.rv_permissions);
        rvPermissions.setLayoutManager(new LinearLayoutManager(this));
        
        permissionList = new ArrayList<>();
        adapter = new PermissionAdapter(permissionList);
        rvPermissions.setAdapter(adapter);
    }
    
    private void loadPermissions() {
        new Thread(() -> {
            try {
                // In a real app, fetch from server
                // For demo, create sample permissions
                createSamplePermissions();
                
                runOnUiThread(() -> {
                    adapter.notifyDataSetChanged();
                    Toast.makeText(this, "Permissions loaded", Toast.LENGTH_SHORT).show();
                });
                
            } catch (Exception e) {
                e.printStackTrace();
                runOnUiThread(() -> {
                    Toast.makeText(this, "Failed to load permissions", Toast.LENGTH_SHORT).show();
                });
            }
        }).start();
    }
    
    private void createSamplePermissions() {
        permissionList.clear();
        
        // Add field permissions
        permissionList.add(new PermissionItem(
            "delta_structure",
            "create",
            1,
            16,
            "Create delta structures",
            true
        ));
        
        permissionList.add(new PermissionItem(
            "internal_data",
            "write",
            1,
            8,
            "Write to internal structures",
            true
        ));
        
        permissionList.add(new PermissionItem(
            "external_data",
            "read",
            1,
            2048,
            "Read from external structures",
            true
        ));
        
        permissionList.add(new PermissionItem(
            "encryption_keys",
            "manage",
            1,
            4,
            "Manage encryption keys",
            false
        ));
        
        permissionList.add(new PermissionItem(
            "user_accounts",
            "administer",
            1,
            1,
            "Administer user accounts",
            false
        ));
    }
    
    class PermissionItem {
        String fieldName;
        String permissionType;
        int deltaMin;
        int deltaMax;
        String description;
        boolean granted;
        
        PermissionItem(String fieldName, String permissionType, int deltaMin, 
                      int deltaMax, String description, boolean granted) {
            this.fieldName = fieldName;
            this.permissionType = permissionType;
            this.deltaMin = deltaMin;
            this.deltaMax = deltaMax;
            this.description = description;
            this.granted = granted;
        }
    }
    
    class PermissionAdapter extends RecyclerView.Adapter<PermissionAdapter.ViewHolder> {
        
        private List<PermissionItem> items;
        
        PermissionAdapter(List<PermissionItem> items) {
            this.items = items;
        }
        
        @Override
        public ViewHolder onCreateViewHolder(android.view.ViewGroup parent, int viewType) {
            View view = getLayoutInflater().inflate(R.layout.item_permission, parent, false);
            return new ViewHolder(view);
        }
        
        @Override
        public void onBindViewHolder(ViewHolder holder, int position) {
            PermissionItem item = items.get(position);
            
            holder.tvFieldName.setText(item.fieldName);
            holder.tvPermissionType.setText(item.permissionType);
            holder.tvDeltaRange.setText("Δ: " + item.deltaMin + " - " + item.deltaMax);
            holder.tvDescription.setText(item.description);
            holder.swGranted.setChecked(item.granted);
            
            holder.swGranted.setOnCheckedChangeListener((buttonView, isChecked) -> {
                item.granted = isChecked;
                updatePermission(item);
            });
        }
        
        @Override
        public int getItemCount() {
            return items.size();
        }
        
        class ViewHolder extends RecyclerView.ViewHolder {
            TextView tvFieldName, tvPermissionType, tvDeltaRange, tvDescription;
            Switch swGranted;
            
            ViewHolder(View itemView) {
                super(itemView);
                tvFieldName = itemView.findViewById(R.id.tv_field_name);
                tvPermissionType = itemView.findViewById(R.id.tv_permission_type);
                tvDeltaRange = itemView.findViewById(R.id.tv_delta_range);
                tvDescription = itemView.findViewById(R.id.tv_description);
                swGranted = itemView.findViewById(R.id.sw_granted);
            }
        }
    }
    
    private void updatePermission(PermissionItem item) {
        new Thread(() -> {
            try {
                // Call API to update permission
                // This is where you'd integrate with your server
                Thread.sleep(500); // Simulate network delay
                
                runOnUiThread(() -> {
                    Toast.makeText(this, "Permission updated", Toast.LENGTH_SHORT).show();
                });
                
            } catch (Exception e) {
                e.printStackTrace();
                runOnUiThread(() -> {
                    Toast.makeText(this, "Failed to update permission", Toast.LENGTH_SHORT).show();
                });
            }
        }).start();
    }
}
