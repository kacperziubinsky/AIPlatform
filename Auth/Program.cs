using System.Text;
using System.Text.Json.Serialization;
using Auth.Data;
using Auth.Infrastructure;
using Auth.Models;
using Auth.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter());
    });

builder.Services.AddOpenApi();
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();

builder.Services.AddDbContext<AuthDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));
builder.Services.AddHealthChecks().AddDbContextCheck<AuthDbContext>();

var jwt = builder.Configuration.GetSection("Jwt");
var key = Encoding.UTF8.GetBytes(jwt["Key"] ?? throw new InvalidOperationException("Missing config: Jwt:Key"));

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(key),
            ValidateIssuer = true,
            ValidIssuer = jwt["Issuer"],
            ValidateAudience = true,
            ValidAudience = jwt["Audience"],
            ValidateLifetime = true,
            ClockSkew = TimeSpan.Zero
        };
    });
builder.Services.AddAuthorization();

var internalApiKey = builder.Configuration["InternalApiKey"]
                     ?? throw new InvalidOperationException("Missing config: InternalApiKey");

string Url(string name) => builder.Configuration[name] ?? throw new InvalidOperationException($"Missing config: {name}");

builder.Services.AddHttpClient<IUserServiceClient, UserServiceClient>(c =>
    {
        c.BaseAddress = new Uri(Url("Services:UserUrl"));
        c.DefaultRequestHeaders.Add("X-Api-Key", internalApiKey);
    })
    .AddStandardResilienceHandler();

builder.Services.AddHttpClient(AccountDataClient.Recruitment, c =>
    {
        c.BaseAddress = new Uri(Url("Services:RecruitmentUrl"));
        c.DefaultRequestHeaders.Add("X-Api-Key", internalApiKey);
    })
    .AddStandardResilienceHandler();

builder.Services.AddHttpClient(AccountDataClient.Offer, c =>
    {
        c.BaseAddress = new Uri(Url("Services:OfferUrl"));
        c.DefaultRequestHeaders.Add("X-Api-Key", internalApiKey);
    })
    .AddStandardResilienceHandler();

builder.Services.AddScoped<IAccountDataClient, AccountDataClient>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IJwtService, JwtService>();
builder.Services.AddSingleton<IPasswordHasher<User>, PasswordHasher<User>>();

var app = builder.Build();

app.UseExceptionHandler();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AuthDbContext>();
    db.Database.Migrate();
}

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseAuthentication();
app.UseAuthorization();

app.MapHealthChecks("/health");
app.MapControllers();

app.Run();
