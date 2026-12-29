package com.deltasystem.network;

import okhttp3.*;
import org.json.JSONObject;
import java.io.IOException;
import java.util.concurrent.TimeUnit;

public class DeltaAPI {
    private static final String BASE_URL = "https://your-server.com/api";
    private OkHttpClient client;
    private String authToken;
    
    public DeltaAPI(Context context) {
        this.client = new OkHttpClient.Builder()
            .addInterceptor(new AuthInterceptor(context))
            .addInterceptor(new DeltaHeaderInterceptor())
            .connectTimeout(30, TimeUnit.SECONDS)
            .readTimeout(30, TimeUnit.SECONDS)
            .writeTimeout(30, TimeUnit.SECONDS)
            .build();
    }
    
    public Response createDeltaStructure(String name, int delta, String type) throws IOException {
        JSONObject json = new JSONObject();
        try {
            json.put("name", name);
            json.put("delta_value", delta);
            json.put("type", type);
            json.put("internal_exponent", 3.0);
            json.put("external_exponent", 0.333);
            
            Request request = new Request.Builder()
                .url(BASE_URL + "/structures/create")
                .post(RequestBody.create(json.toString(), MediaType.parse("application/json")))
                .build();
            
            return client.newCall(request).execute();
        } catch (Exception e) {
            throw new IOException("Failed to create request", e);
        }
    }
    
    public Response storeData(String structureId, byte[] data, JSONObject metadata) throws IOException {
        // Apply local delta processing first
        byte[] processedData = DeltaProcessor.processData(data, metadata.optInt("delta", 4));
        
        // Create multipart request
        MultipartBody.Builder bodyBuilder = new MultipartBody.Builder()
            .setType(MultipartBody.FORM)
            .addFormDataPart("structure_id", structureId)
            .addFormDataPart("metadata", metadata.toString())
            .addFormDataPart("data", "data.bin",
                RequestBody.create(processedData, MediaType.parse("application/octet-stream")));
        
        Request request = new Request.Builder()
            .url(BASE_URL + "/data/store")
            .post(bodyBuilder.build())
            .build();
        
        return client.newCall(request).execute();
    }
    
    public Response checkPermissions(String structureId, String[] fields, String operation) throws IOException {
        JSONObject json = new JSONObject();
        try {
            json.put("structure_id", structureId);
            json.put("fields", new JSONArray(fields));
            json.put("operation", operation);
            
            Request request = new Request.Builder()
                .url(BASE_URL + "/permissions/check")
                .post(RequestBody.create(json.toString(), MediaType.parse("application/json")))
                .build();
            
            return client.newCall(request).execute();
        } catch (Exception e) {
            throw new IOException("Failed to check permissions", e);
        }
    }
    
    public Response getDeltaCapacity(int delta) throws IOException {
        Request request = new Request.Builder()
            .url(BASE_URL + "/delta/calculate?delta=" + delta)
            .get()
            .build();
        
        return client.newCall(request).execute();
    }
    
    private static class AuthInterceptor implements Interceptor {
        private Context context;
        
        public AuthInterceptor(Context context) {
            this.context = context;
        }
        
        @Override
        public Response intercept(Chain chain) throws IOException {
            Request original = chain.request();
            
            // Get token from secure storage
            String token = TokenManager.getInstance(context).getAccessToken();
            
            if (token != null) {
                Request.Builder builder = original.newBuilder()
                    .header("Authorization", "Bearer " + token)
                    .header("X-Device-ID", getDeviceId());
                
                // Add delta signature if needed
                if (original.body() != null && original.body().contentLength() > 0) {
                    builder.header("X-Delta-Signature", generateDeltaSignature(original));
                }
                
                return chain.proceed(builder.build());
            }
            
            return chain.proceed(original);
        }
        
        private String getDeviceId() {
            SharedPreferences prefs = context.getSharedPreferences("delta_auth", Context.MODE_PRIVATE);
            return prefs.getString("device_uuid", "");
        }
        
        private String generateDeltaSignature(Request request) {
            // Generate signature based on request and delta parameters
            try {
                AuthenticationManager auth = new AuthenticationManager(context);
                String dataToSign = request.url().toString() + request.method();
                
                if (request.body() != null) {
                    // For simplicity, we'll just use URL and method
                    // In production, include body hash
                }
                
                byte[] signature = auth.signData(dataToSign.getBytes());
                return Base64.encodeToString(signature, Base64.NO_WRAP);
            } catch (Exception e) {
                return "";
            }
        }
    }
    
    private static class DeltaHeaderInterceptor implements Interceptor {
        @Override
        public Response intercept(Chain chain) throws IOException {
            Request original = chain.request();
            
            Request.Builder builder = original.newBuilder()
                .header("X-Delta-System", "1.0")
                .header("X-Delta-Algorithm", "∑ = 1.7 × 2048 × ∆³ / ∆^(1/3)")
                .header("User-Agent", "DeltaSystem-Android/1.0");
            
            return chain.proceed(builder.build());
        }
    }
}
